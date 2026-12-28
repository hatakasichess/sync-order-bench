import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publicNumbers, table, wilson } from '../scripts/lib/results.mjs';

const attempt = (over = {}) => ({
  model: 'm', attempt: 1, started: 't', solved: false, failToPass: [3, 19], broken: ['secret test'], missedF2P: ['another secret'],
  messages: { x: 'code' }, summary: 'code', run: 'folder', turns: 5, minutes: 2.5, costUsd: 0.123, stopped: null, ...over
});

test('only numbers are published', () => {
  const text = JSON.stringify(publicNumbers(attempt()));
  assert.doesNotMatch(text, /secret|code|folder/);
  assert.deepEqual([publicNumbers(attempt()).broken, publicNumbers(attempt()).costUsd], [1, 0.12]);
});

test('five of five does not mean always', () => {
  const [lo, hi] = wilson(5, 5);
  assert.ok(lo > 0.56 && lo < 0.57, `${lo}`);
  assert.ok(hi > 0.999);
  assert.deepEqual(wilson(0, 0), [0, 1]);
});

test('one row per model, with ranges', () => {
  const text = table([attempt(), attempt({ attempt: 2, solved: true, minutes: 4, costUsd: null })].map(publicNumbers));
  assert.match(text, /\| m \| 1 of 2 \| 9–91% \| 2\.5–4\.0 \| \$0\.12 \|/);
});
