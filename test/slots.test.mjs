import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { withSlot } from '../scripts/lib/slots.mjs';

test('no more jobs than slots, and a failed job frees its slot', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'slots-'));
  let running = 0, most = 0;
  const job = (fail) => withSlot(async () => {
    most = Math.max(most, ++running);
    await new Promise((r) => setTimeout(r, 20));
    running--;
    if (fail) throw new Error('failed');
    return 'done';
  }, { slots: 2, folder, wait: 5 });
  const results = await Promise.allSettled([job(), job(true), job(), job(true), job()]);
  rmSync(folder, { recursive: true });
  assert.equal(most, 2);
  assert.deepEqual(results.map((r) => r.value ?? r.reason.message), ['done', 'failed', 'done', 'failed', 'done']);
});
