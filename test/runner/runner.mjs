// Runs scripts/run-models.mjs from start to end on the example, with a stand-in for the model. Needs Docker
// and the image of the example.   node test/runner/runner.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'runner-'));
const task = join(dir, 'task'), bin = join(dir, 'bin');
cpSync(join(root, 'examples', 'water-meter'), task, { recursive: true });
mkdirSync(bin);
const fake = join(root, 'test', 'runner', 'fake-claude.mjs');
writeFileSync(join(bin, 'claude.cmd'), `@"${process.execPath}" "${fake}" %*\r\n`);
writeFileSync(join(bin, 'claude'), `#!/bin/sh\nexec "${process.execPath}" "${fake}" "$@"\n`);
chmodSync(join(bin, 'claude'), 0o755);

const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== 'PATH'));
Object.assign(env, { PATH: bin + delimiter + process.env.PATH, RUNS: join(dir, 'runs'), FAKE_PATCH: join(task, 'solution', 'solution.patch') });
const run = (...args) => {
  const p = spawnSync(process.execPath, [join(root, 'scripts', 'run-models.mjs'), '--task', task, '--each', '0.2', ...args], { env, encoding: 'utf8' });
  assert.equal(p.status, 0, p.stderr);
  return p.stdout;
};
const stored = () => JSON.parse(readFileSync(join(task, 'results', 'results.json'), 'utf8')).map((r) => [r.model, r.attempt, r.solved, r.error ?? null]);

try {
  run('--models', 'solve,touch,nothing', '--attempts', '1', '--total', '1');
  const first = [['nothing', 1, false, 'no changes'], ['solve', 1, true, null], ['touch', 1, false, null]];
  assert.deepEqual(stored(), first);
  assert.match(run('--models', 'solve', '--attempts', '1', '--total', '1'), /^0 attempts to do, \$0\.30 already spent/);
  assert.match(run('--models', 'solve', '--attempts', '2', '--total', '0.4'), /stopped at the limit/);
  assert.match(run('--models', 'limit', '--attempts', '2', '--total', '1', '--at-once', '1'), /not counted {2}limit #1: usage limit reached/);
  assert.deepEqual(stored(), first);
  // An attempt that does not count still cost money.
  assert.match(run('--models', 'solve', '--attempts', '1', '--total', '1', '--dry-run'), /\$0\.40 already spent/);
  console.log('ok: answers are graded, stored once, kept under the limit, and a failure of the client is not counted');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
