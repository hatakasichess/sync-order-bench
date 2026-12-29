import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Budget, rounds, spentOn } from '../scripts/lib/budget.mjs';

test('attempts that run at the same time cannot pass the total together', () => {
  const b = new Budget({ total: 7, each: 3 });
  assert.deepEqual([b.start(), b.start(), b.start()], [true, true, false]);
  assert.equal(b.exhausted, false); // a running attempt may turn out cheap
  b.finish(0.5);
  assert.equal(b.start(), true);
});

test('stops for good when the next attempt could pass the total', () => {
  const b = new Budget({ total: 7, each: 3, spent: 4.5 });
  assert.deepEqual([b.start(), b.exhausted], [false, true]);
});

test('an unknown cost counts as the whole limit of the attempt', () => {
  const b = new Budget({ total: 7, each: 3 });
  b.start();
  b.finish(null);
  assert.equal(b.spent, 3);
});

test('refuses to run without a total', () => {
  assert.throws(() => new Budget({ total: 0, each: 3 }));
  assert.throws(() => new Budget({ total: NaN, each: 3 }));
});

test('goes in rounds and leaves out what is stored', () => {
  const queue = rounds(['m1', 'm2'], 2, [{ model: 'm1', attempt: 1 }]);
  assert.deepEqual(queue.map((q) => `${q.model}#${q.attempt}`), ['m2#1', 'm1#2', 'm2#2']);
});

test('adds up earlier attempts, an unknown cost as the whole limit', () => {
  assert.equal(spentOn([{ costUsd: 0.5 }, { costUsd: null }, { costUsd: 0 }], 3), 3.5);
});
