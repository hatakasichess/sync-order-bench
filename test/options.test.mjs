import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flag, option } from '../scripts/lib/options.mjs';

test('reads values, fallbacks and flags', () => {
  const argv = ['--task', 'examples/x', '--record'];
  assert.deepEqual([option('task', 'y', argv), option('only', 'z', argv), flag('record', argv), flag('dry-run', argv)], ['examples/x', 'z', true, false]);
});

test('a forgotten value is an error, not the next option', () => {
  assert.throws(() => option('task', 'y', ['--task', '--record']), /needs a value/);
  assert.throws(() => option('total', 0, ['--total']), /needs a value/);
});
