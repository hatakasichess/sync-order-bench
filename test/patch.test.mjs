import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { diffFolders, normalizeDiff } from '../scripts/lib/patch.mjs';

function folders(base, work) {
  const dir = mkdtempSync(join(tmpdir(), 'diff-'));
  for (const [name, files] of Object.entries({ base, work })) {
    mkdirSync(join(dir, name));
    for (const [file, text] of Object.entries(files)) writeFileSync(join(dir, name, file), text);
  }
  return dir;
}

test('new, changed and deleted files get paths without base and work', () => {
  const dir = folders({ 'a.txt': 'one\n', 'gone.txt': 'x\n' }, { 'a.txt': 'two\n', 'new.txt': 'n\n' });
  const diff = diffFolders(dir);
  rmSync(dir, { recursive: true });
  assert.doesNotMatch(diff, /^(diff|---|\+\+\+).*\b(base|work)\//m);
  for (const line of ['--- a/a.txt', '+++ b/a.txt', '+++ b/new.txt', '--- a/gone.txt', '--- /dev/null']) assert.ok(diff.includes(line), line);
});

test('no changes give an empty patch', () => {
  const dir = folders({ 'a.txt': 'same\n' }, { 'a.txt': 'same\n' });
  assert.equal(diffFolders(dir), '');
  rmSync(dir, { recursive: true });
});

test('a changed line that looks like a path stays as it is', () => {
  assert.equal(normalizeDiff('+see work/file and base/file\n'), '+see work/file and base/file\n');
});
