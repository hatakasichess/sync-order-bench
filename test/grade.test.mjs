import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dockerRun, grade } from '../scripts/lib/grade.mjs';

test('grading is repeated once, and only after a failure of the container', async () => {
  const answers = (list) => { let n = 0; const run = async () => list[n++]; run.calls = () => n; return run; };
  const flaky = answers([{ error: 'no report', infrastructure: true }, { tests: {} }]);
  assert.deepEqual(await grade({}, null, flaky), { tests: {} });
  const down = answers([{ infrastructure: true, error: 1 }, { infrastructure: true, error: 2 }, { tests: {} }]);
  assert.equal((await grade({}, null, down)).error, 2);
  const wrong = answers([{ error: 'the patch does not apply', infrastructure: false }, { tests: {} }]);
  await grade({}, null, wrong);
  assert.equal(wrong.calls(), 1);
});

test('a container never gets a network', () => {
  const args = dockerRun({ image: 'x', memory: '512m' }, ['-e', 'A=1'], ['sh', '-c', 'true']);
  assert.deepEqual(args, ['run', '--rm', '--network', 'none', '--memory', '512m', '--cpus', '3', '-e', 'A=1', 'x', 'sh', '-c', 'true']);
});
