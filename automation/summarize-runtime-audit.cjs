const { spawnSync } = require('node:child_process');
const result = spawnSync('npm.cmd', ['audit','--omit=dev','--json'], { encoding:'utf8',maxBuffer:64*1024*1024,shell:true });
if(!result.stdout) throw new Error(result.stderr||'No audit JSON');
const audit=JSON.parse(result.stdout), m=audit.metadata?.vulnerabilities||{};
const direct=Object.entries(audit.vulnerabilities||{}).filter(([,v])=>v.isDirect).map(([name,v])=>({name,severity:v.severity,range:v.range,fixAvailable:v.fixAvailable}));
console.log(JSON.stringify({exitCode:result.status,total:m.total||0,critical:m.critical||0,high:m.high||0,moderate:m.moderate||0,low:m.low||0,direct,installedN8n:require('./node_modules/n8n/package.json').version}));
