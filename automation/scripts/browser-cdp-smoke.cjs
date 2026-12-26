const fs = require('node:fs');
const path = require('node:path');

const port = Number(process.env.PUREFLOW_CDP_PORT || 9333);
const output = path.join(__dirname, '..', 'generated', 'browser-smoke.png');

async function main() {
  const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) => {
    if (!response.ok) throw new Error(`DevTools target query failed with HTTP ${response.status}`);
    return response.json();
  });
  const target = targets.find((entry) => entry.type === 'page' && entry.url === 'https://example.com/');
  if (!target?.webSocketDebuggerUrl) throw new Error('The isolated example.com page was not found on the expected DevTools port.');

  const socket = new WebSocket(target.webSocketDebuggerUrl);
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (!message.id) return;
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  });
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  const dom = await send('Runtime.evaluate', {
    expression: 'JSON.stringify({url:location.href,title:document.title,body:document.body.innerText})',
    returnByValue: true,
  });
  const page = JSON.parse(dom.result.value);
  const accessibility = await send('Accessibility.getFullAXTree');
  const titleNode = accessibility.nodes.find((node) => node.role?.value === 'RootWebArea' && node.name?.value === 'Example Domain');
  if (page.url !== target.url || page.title !== 'Example Domain' || !page.body.includes('This domain is for use in documentation examples') || !titleNode) {
    throw new Error(`Page evidence did not match target URL, DOM, and accessibility tree: ${JSON.stringify({ page, targetUrl: target.url, titleNode: Boolean(titleNode), accessibility: accessibility.nodes.slice(0, 12).map((node) => ({ role: node.role?.value, name: node.name?.value })) })}`);
  }

  const screenshot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  const bytes = Buffer.from(screenshot.data, 'base64');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, bytes);
  const dimensions = { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  socket.close();
  console.log(JSON.stringify({ targetId: target.id, url: page.url, title: page.title, accessibilityHeading: titleNode.name.value, screenshot: output, ...dimensions }, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
