import fs from 'node:fs/promises';
import path from 'node:path';

const workflowPath = path.resolve('pureflow-instagram-daily.json');
const builderPath = path.resolve('scripts/build-production-workflow.mjs');
const backupDir = path.resolve('backups');
const stamp = Date.now();
await fs.mkdir(backupDir, { recursive: true });
const workflowText = await fs.readFile(workflowPath, 'utf8');
const builderText = await fs.readFile(builderPath, 'utf8');
await fs.writeFile(path.join(backupDir, `pre-binary-normalize-workflow-${stamp}.json`), workflowText);
await fs.writeFile(path.join(backupDir, `pre-binary-normalize-builder-${stamp}.mjs`), builderText);

const workflow = JSON.parse(workflowText);
const node = (name) => {
  const result = workflow.nodes.find((entry) => entry.name === name);
  if (!result) throw new Error(`Missing workflow node: ${name}`);
  return result;
};
const binaryParameter = (entry) => {
  const parameter = entry.parameters.bodyParameters?.parameters?.find((item) => item.parameterType === 'formBinaryData');
  if (!parameter) throw new Error(`Missing binary form parameter in ${entry.name}`);
  return parameter;
};
node('Download product reference').parameters.options.response.response.outputPropertyName = 'data';
const imageNode = node('Generate product-specific AI image');
imageNode.parameters.options.response.response.outputPropertyName = 'data';
binaryParameter(imageNode).inputDataFieldName = 'data';
binaryParameter(node('Upload AI image to public Vercel Blob')).inputDataFieldName = 'data';

const replacements = [
  ["outputPropertyName:'referenceImage'", "outputPropertyName:'data'"],
  ["outputPropertyName:'generatedImage'", "outputPropertyName:'data'"],
  ["inputDataFieldName:'referenceImage'", "inputDataFieldName:'data'"],
  ["inputDataFieldName:'generatedImage'", "inputDataFieldName:'data'"],
];
let updatedBuilder = builderText;
for (const [before, after] of replacements) {
  if (!updatedBuilder.includes(before)) throw new Error(`Builder field mapping not found: ${before}`);
  updatedBuilder = updatedBuilder.replace(before, after);
}
await fs.writeFile(workflowPath, `${JSON.stringify(workflow, null, 2)}\n`);
await fs.writeFile(builderPath, updatedBuilder);
console.log(JSON.stringify({
  updated: true,
  workflow: path.relative(process.cwd(), workflowPath),
  builder: path.relative(process.cwd(), builderPath),
  binaryField: 'data',
  backups: [
    path.relative(process.cwd(), path.join(backupDir, `pre-binary-normalize-workflow-${stamp}.json`)),
    path.relative(process.cwd(), path.join(backupDir, `pre-binary-normalize-builder-${stamp}.mjs`)),
  ],
}));
