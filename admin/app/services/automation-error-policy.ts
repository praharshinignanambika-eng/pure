import { createHash } from 'node:crypto';

export type AutomationErrorInput = {
  execution?: unknown;
  workflow?: unknown;
  error?: unknown;
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function shortText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

export function normalizeAutomationError(input: AutomationErrorInput) {
  const execution = record(input.execution);
  const workflow = record(input.workflow);
  const nestedError = record(execution.error ?? input.error);
  const executionId = shortText(execution.id, 120);
  const workflowId = shortText(workflow.id, 120);
  const workflowName = shortText(workflow.name, 160);
  const node = shortText(nestedError.nodeName ?? record(nestedError.node).name ?? execution.lastNodeExecuted, 160);
  const message = shortText(nestedError.message ?? input.error, 1000) || 'Unspecified n8n workflow error';
  const stableId = /^[A-Za-z0-9_-]{1,120}$/.test(executionId)
    ? `execution-${executionId}`
    : `event-${createHash('sha256').update(JSON.stringify(input).slice(0, 12000)).digest('hex').slice(0, 40)}`;
  return { id: stableId, executionId, workflowId, workflowName, node, message };
}

