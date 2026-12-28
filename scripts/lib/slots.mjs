import { mkdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const STALE = 15 * 60_000;

/**
 * Runs `work` when one of the slots is free. The slots are folders, so they are shared by all processes on
 * this computer: the verifier, the runner and the test tool of every model. A task container may need 3 GB
 * and several at once can take Docker down, so the default is one. Set SLOTS to change it.
 */
export async function withSlot(work, { slots = Number(process.env.SLOTS ?? 1), folder = tmpdir(), wait = 500 } = {}) {
  for (;;) {
    for (let i = 0; i < slots; i++) {
      const slot = join(folder, `bench-slot-${i}`);
      try {
        mkdirSync(slot);
      } catch {
        // Taken. A process that was killed leaves its slot behind.
        try { if (Date.now() - statSync(slot).mtimeMs > STALE) rmSync(slot, { recursive: true, force: true }); } catch { /* freed just now */ }
        continue;
      }
      try { return await work(); } finally { rmSync(slot, { recursive: true, force: true }); }
    }
    await new Promise((r) => setTimeout(r, wait));
  }
}
