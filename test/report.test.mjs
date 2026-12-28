import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readReport } from '../scripts/lib/report.mjs';

test('reads the report between other output', () => {
  const r = readReport('noise\n@@REPORT@@{"tests":{"a":"passed"},"messages":{}}\nmore');
  assert.deepEqual([r.tests, r.editedProtected, r.error], [{ a: 'passed' }, [], undefined]);
});

test('a missing or broken report is a failure of the container, not of the answer', () => {
  assert.equal(readReport('', 'Killed').infrastructure, true);
  assert.match(readReport('', 'Killed').error, /Killed/);
  assert.equal(readReport('@@REPORT@@{"tests":').infrastructure, true);
  assert.equal(readReport('@@REPORT@@{"error":"no test report"}').infrastructure, true);
});

test('a patch that does not apply is a failure of the answer', () => {
  assert.equal(readReport('@@REPORT@@{"error":"the patch does not apply"}').infrastructure, false);
});
