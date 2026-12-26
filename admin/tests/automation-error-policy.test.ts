import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeAutomationError } from '../app/services/automation-error-policy';

test('automation failure events are sanitized and deduplicated by execution ID', () => {
  const normalized = normalizeAutomationError({
    execution: { id: 'exec_123', lastNodeExecuted: 'Generate image', error: { message: 'network\n timeout' } },
    workflow: { id: 'wf1', name: 'PUREFLOW daily post' },
  });
  assert.equal(normalized.id, 'execution-exec_123');
  assert.equal(normalized.node, 'Generate image');
  assert.equal(normalized.message, 'network timeout');
  assert.equal(normalized.workflowName, 'PUREFLOW daily post');
});

test('automation failure events bound untrusted text fields', () => {
  const normalized = normalizeAutomationError({ error: 'x'.repeat(1500) });
  assert.equal(normalized.message.length, 1000);
  assert.match(normalized.id, /^event-[a-f0-9]{40}$/);
});
