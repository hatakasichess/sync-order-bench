import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WaterMeter } from '../src/meter.mjs';

const reading = (id, at, value) => ({ id, at: `${at}T08:00:00Z`, value });

test('the water between two readings belongs to the month of the later one', () => {
  const meter = new WaterMeter();
  meter.record([reading('a', '2026-10-30', 1000), reading('b', '2026-11-02', 1600), reading('c', '2026-11-20', 4000)]);
  assert.deepEqual(meter.usage(), { '2026-11': 3000 });
});

test('a lower value means a new meter', () => {
  const meter = new WaterMeter();
  meter.record([reading('a', '2026-11-01', 9000), reading('b', '2026-11-10', 400)]);
  assert.deepEqual(meter.usage(), { '2026-11': 400 });
});

test('a reading that is sent twice counts once', () => {
  const meter = new WaterMeter();
  const all = [reading('a', '2026-11-01', 100), reading('b', '2026-11-10', 300)];
  meter.record(all);
  meter.record(all);
  assert.deepEqual(meter.usage(), { '2026-11': 200 });
});
