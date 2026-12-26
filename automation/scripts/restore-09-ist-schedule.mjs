import fs from 'node:fs/promises';
import path from 'node:path';

const workflowPath = path.resolve('pureflow-instagram-daily.json');
const backupDir = path.resolve('backups');
const workflow = JSON.parse(await fs.readFile(workflowPath, 'utf8'));
const schedule = workflow.nodes.find((node) => node.name === 'Daily 09:00 IST');
if (!schedule?.parameters?.rule?.interval?.[0]) {
  throw new Error('Expected daily schedule node was not found in the production workflow export.');
}

await fs.mkdir(backupDir, { recursive: true });
const backupPath = path.join(backupDir, `pre-restore-schedule-${Date.now()}.json`);
await fs.copyFile(workflowPath, backupPath);
schedule.parameters.rule.interval[0].triggerAtHour = 9;
schedule.parameters.rule.interval[0].triggerAtMinute = 0;
workflow.settings = { ...workflow.settings, timezone: 'Asia/Kolkata' };
await fs.writeFile(workflowPath, `${JSON.stringify(workflow, null, 2)}\n`);
console.log(JSON.stringify({
  changed: true,
  backup: path.relative(process.cwd(), backupPath),
  workflow: path.relative(process.cwd(), workflowPath),
  timezone: workflow.settings.timezone,
  dailyHour: schedule.parameters.rule.interval[0].triggerAtHour,
  dailyMinute: schedule.parameters.rule.interval[0].triggerAtMinute,
}));
