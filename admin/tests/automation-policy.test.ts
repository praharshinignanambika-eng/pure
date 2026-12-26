import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canRecoverGeneratedAutomationRun,
  chooseDailyAutomationProduct,
  isAutomationTransitionAllowed,
  isStaleAutomationReservation,
  isValidAutomationRunDate,
  type AutomationProduct,
} from '../app/services/automation-policy';

const products: AutomationProduct[] = [
  { id: 'pf-01-01', name: 'AquaOne Smart RO', category: 'Water Purifiers' },
  { id: 'pf-01-02', name: 'PureSense 7-Stage', category: 'Water Purifiers' },
  { id: 'pf-01-03', name: 'ClearFlow Elite', category: 'Water Purifiers' },
];

test('automation run dates are strict ISO calendar dates', () => {
  assert.equal(isValidAutomationRunDate('2026-12-26'), true);
  assert.equal(isValidAutomationRunDate('2024-02-29'), true);
  assert.equal(isValidAutomationRunDate('2026-02-29'), false);
  assert.equal(isValidAutomationRunDate('20261226'), false);
});

test('daily product rotation is deterministic and skips published products first', () => {
  const day = '2026-12-26';
  const first = chooseDailyAutomationProduct(products, day, new Set());
  assert.deepEqual(first, chooseDailyAutomationProduct(products, day, new Set()));
  const notPublished = chooseDailyAutomationProduct(products, day, new Set([first!.id]));
  assert.notEqual(notPublished?.id, first?.id);
});

test('automation status transitions prevent returning to publish after success', () => {
  assert.equal(isAutomationTransitionAllowed('reserved', 'generated'), true);
  assert.equal(isAutomationTransitionAllowed('generated', 'publishing'), true);
  assert.equal(isAutomationTransitionAllowed('publishing', 'published'), true);
  assert.equal(isAutomationTransitionAllowed('published', 'publishing'), false);
  assert.equal(isAutomationTransitionAllowed('failed', 'reserved'), true);
});

test('stale reserved automation slots can be recovered without reclaiming fresh or malformed records', () => {
  const now = 1_800_000_000_000;
  assert.equal(isStaleAutomationReservation(now - 15 * 60 * 1000, now), true);
  assert.equal(isStaleAutomationReservation(now - 14 * 60 * 1000, now), false);
  assert.equal(isStaleAutomationReservation(now + 1, now), false);
  assert.equal(isStaleAutomationReservation(null, now), false);
});

test('only stale generated daily runs can be reclaimed for an automatic retry', () => {
  const now = 1_800_000_000_000;
  assert.equal(canRecoverGeneratedAutomationRun('generated', now - 15 * 60 * 1000, now), true);
  assert.equal(canRecoverGeneratedAutomationRun('generated', now - 14 * 60 * 1000, now), false);
  assert.equal(canRecoverGeneratedAutomationRun('publishing', now - 30 * 60 * 1000, now), false);
  assert.equal(canRecoverGeneratedAutomationRun('published', now - 30 * 60 * 1000, now), false);
  assert.equal(canRecoverGeneratedAutomationRun('generated', null, now), false);
});
