// The same readings, sent in different ways, must give the same use of water: the one that the readings
// give on their own.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WaterMeter } from '../../src/meter.mjs';

const DAY = 86_400_000;
function random(seed) {
  let s = seed;
  const next = () => ((s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) >>> 8) / 0x800000;
  return { int: (n) => Math.floor(next() * n), chance: (p) => next() < p };
}

/** Readings over about three months, in order. Now and then the meter is replaced. */
function history(r) {
  let t = Date.UTC(2026, 9, 1 + r.int(20)), value = 1000 + r.int(5000);
  return Array.from({ length: 12 + r.int(10) }, () => {
    t += DAY + r.int(6 * DAY);
    value = r.chance(0.12) ? r.int(value) : value + r.int(900);
    return { id: `r${r.int(1e9)}-${t}`, at: new Date(t).toISOString(), value };
  });
}

/** What the readings give, whatever the deliveries were. */
function expected(readings) {
  const months = {};
  for (let i = 1; i < readings.length; i++) {
    const [a, b] = [readings[i - 1].value, readings[i].value];
    const month = readings[i].at.slice(0, 7);
    months[month] = (months[month] ?? 0) + (b >= a ? b - a : b);
  }
  return months;
}
const sorted = (usage) => Object.entries(usage).sort();

function check(name, send) {
  test(name, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = random(seed);
      const readings = history(r);
      const meter = new WaterMeter();
      for (const group of send(readings, r)) meter.record(group);
      assert.deepEqual(sorted(meter.usage()), sorted(expected(readings)), `seed ${seed}`);
    }
  });
}

const shuffle = (list, r) => list.map((x) => [r.int(1e9), x]).sort(([a], [b]) => a - b).map(([, x]) => x);
check('nothing is late', (all) => all.map((x) => [x]));
check('nothing is late, sent in groups', (all) => [all.slice(0, 5), all.slice(5, 9), all.slice(9)]);
check('one phone is offline', (all, r) => {
  const offline = all.map(() => r.chance(0.4));
  return [...all.filter((_, i) => !offline[i]).map((x) => [x]), all.filter((_, i) => offline[i])];
});
check('every reading arrives on its own, in any order', (all, r) => shuffle(all, r).map((x) => [x]));

test('the story from the issue', () => {
  const at = (day) => `2026-11-${day}T08:00:00Z`;
  const meter = new WaterMeter();
  meter.record([{ id: 'a', at: at('01'), value: 1000 }]);
  meter.record([{ id: 'c', at: at('20'), value: 2000 }]);
  meter.record([{ id: 'b', at: at('10'), value: 1500 }]);
  assert.deepEqual(meter.usage(), { '2026-11': 1000 });
});

test('two readings at the same time end the same way in both orders', () => {
  const at = '2026-11-10T08:00:00Z';
  const first = { id: 'a', at: '2026-11-01T08:00:00Z', value: 1000 };
  const [x, y] = [{ id: 'x', at, value: 1500 }, { id: 'y', at, value: 1200 }];
  const [one, two] = [new WaterMeter(), new WaterMeter()];
  for (const r of [first, x, y]) one.record([r]);
  for (const r of [first, y, x]) two.record([r]);
  assert.deepEqual(one.usage(), two.usage());
});
