import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handle, testFiles } from '../scripts/lib/tool.mjs';

const workspace = { testsFolder: 'meter/test', testPattern: '\\.test\\.mjs$' };

test('takes test files with or without their folder', () => {
  assert.deepEqual(testFiles(['a.test.mjs', './meter/test/b.test.mjs', 'meter/test/c.test.mjs'], workspace), ['a.test.mjs', 'b.test.mjs', 'c.test.mjs']);
});

test('drops options, other folders and shell characters', () => {
  assert.deepEqual(testFiles(['--import=x.test.mjs', '../x.test.mjs', '/etc/x.test.mjs', 'a b.test.mjs', '$(id).test.mjs', 'notes.txt', 5], workspace), []);
  assert.deepEqual(testFiles('a.test.mjs', workspace), []);
  assert.deepEqual(testFiles(undefined, workspace), []);
});

test('speaks enough MCP for one tool', async () => {
  const run = async (files) => `ran ${files}`;
  const ask = (m) => handle({ jsonrpc: '2.0', ...m }, workspace, run);
  assert.equal((await ask({ id: 1, method: 'initialize', params: { protocolVersion: 'v' } })).result.protocolVersion, 'v');
  assert.deepEqual((await ask({ id: 2, method: 'tools/list' })).result.tools.map((t) => t.name), ['run_tests']);
  assert.equal((await ask({ id: 3, method: 'tools/call', params: { name: 'run_tests', arguments: { files: ['a'] } } })).result.content[0].text, 'ran a');
  assert.equal((await ask({ id: 4, method: 'tools/call', params: { name: 'shell' } })).error.code, -32601);
  assert.equal(await ask({ method: 'notifications/initialized' }), null);
});
