const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const result = spawnSync('npm.cmd', ['audit','--json'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: true });
if (!result.stdout) throw new Error(result.stderr || 'npm audit emitted no JSON');
fs.writeFileSync('dependency-audit.json', result.stdout, 'utf8');
const audit = JSON.parse(result.stdout);
const metadata = audit.metadata?.vulnerabilities || {};
const details = Object.entries(audit.vulnerabilities || {}).map(([name, value]) => ({ name, severity: value.severity, isDirect: value.isDirect, range: value.range, fixAvailable: value.fixAvailable, via: (value.via || []).map(v => typeof v === 'string' ? v : v.title) }));
console.log(JSON.stringify({npmExitCode:result.status,total:metadata.total||0,severities:{critical:metadata.critical||0,high:metadata.high||0,moderate:metadata.moderate||0,low:metadata.low||0},packages:details.slice(0,40),report:'automation/dependency-audit.json'}));
