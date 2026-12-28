import assert from 'node:assert/strict';
import { test } from 'node:test';
import { judge, record } from '../scripts/lib/judge.mjs';

const task = { failToPass: ['a', 'b'], passToPass: ['c'] };
const report = (tests) => ({ tests });

test('solved only when every listed test passes', () => {
  assert.equal(judge(task, report({ a: 'passed', b: 'passed', c: 'passed' })).solved, true);
  const half = judge(task, report({ a: 'passed', b: 'failed', c: 'passed' }));
  assert.deepEqual([half.solved, half.failToPass, half.missedF2P], [false, [1, 2], ['b']]);
});

test('fixing the issue but breaking something else is not solved', () => {
  const v = judge(task, report({ a: 'passed', b: 'passed', c: 'failed' }));
  assert.deepEqual([v.solved, v.broken], [false, ['c']]);
});

test('a test that did not run counts as failed', () => {
  const v = judge(task, report({ a: 'passed', c: 'skipped' }));
  assert.deepEqual([v.missedF2P, v.broken], [['b'], ['c']]);
});

test('an error in the report is never a success', () => {
  assert.equal(judge(task, { error: 'no changes' }).solved, false);
});

test('a task without fail-to-pass tests cannot be solved', () => {
  assert.equal(judge({ failToPass: [], passToPass: ['c'] }, report({ c: 'passed' })).solved, false);
});

test('record sorts the tests of the untouched code into two lists', () => {
  assert.deepEqual(record(report({ z: 'failed', c: 'passed', a: 'failed' })), { failToPass: ['a', 'z'], passToPass: ['c'] });
});
