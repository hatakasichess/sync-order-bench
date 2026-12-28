import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readAnswer } from '../scripts/lib/answer.mjs';

const result = (over) => ({ type: 'result', subtype: 'success', is_error: false, result: 'done', total_cost_usd: 0.5, ...over });

test('reads one object or a list of messages', () => {
  assert.equal(readAnswer(JSON.stringify(result())).total_cost_usd, 0.5);
  const listed = readAnswer(JSON.stringify([{ type: 'system' }, result()]));
  assert.deepEqual([listed.result, listed.noAnswer], ['done', false]);
});

test('a model that used up its budget has answered', () => {
  assert.equal(readAnswer(JSON.stringify(result({ is_error: true, subtype: 'error_max_budget_usd' }))).noAnswer, false);
});

test('a usage limit or an API error is not a failure of the model', () => {
  assert.equal(readAnswer(JSON.stringify(result({ is_error: true, result: 'usage limit reached' }))).noAnswer, true);
  assert.equal(readAnswer(JSON.stringify(result({ is_error: true, subtype: 'error_during_execution' }))).noAnswer, true);
});

test('output without a result is not an answer', () => {
  assert.deepEqual([readAnswer('', 'not logged in\n').noAnswer, readAnswer('', 'not logged in\n').result], [true, 'not logged in']);
  assert.equal(readAnswer('[{"type":"system"}]').noAnswer, true);
});
