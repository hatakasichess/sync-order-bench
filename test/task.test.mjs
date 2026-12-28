import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { loadTask } from '../scripts/lib/task.mjs';

test('the example is a complete task', () => {
  const task = loadTask('examples/water-meter');
  assert.ok(task.solution);
  assert.ok(task.wrong.length >= 3);
  assert.ok(task.failToPass.length > 0 && task.passToPass.length > 0);
  assert.equal(readFileSync(task.issueFile, 'utf8').split('\n')[0], `# ${task.title}`);
  assert.ok(existsSync(task.environmentDir));
});

test('no test is in both lists', () => {
  const task = loadTask('examples/water-meter');
  assert.deepEqual(task.failToPass.filter((t) => task.passToPass.includes(t)), []);
});

test('a folder without a task is refused', () => {
  assert.throws(() => loadTask('docs'), /task.json is missing/);
});
