// A one-tool MCP server for the model under test: runs the repository's own tests on its working copy, in
// the task image, without network. The model gets no shell and never sees the hidden tests.
//   node run-tests-tool.mjs <task folder> <working copy>
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { dockerRun } from './lib/grade.mjs';
import { withSlot } from './lib/slots.mjs';
import { loadTask } from './lib/task.mjs';
import { handle, testFiles } from './lib/tool.mjs';

const task = loadTask(process.argv[2]);
const work = process.argv[3];

function runTests(files) {
  const { folder, target, command } = task.workspace;
  const args = dockerRun(task, ['--mount', `type=bind,source=${join(work, folder)},target=${target},readonly`],
    ['sh', '-c', `${command} "$@" 2>&1 | tail -c 14000`, '_', ...testFiles(files, task.workspace)]);
  return withSlot(() => new Promise((resolve) =>
    execFile('docker', args, { timeout: 420_000, maxBuffer: 1 << 24 }, (e, out, err) => resolve(out || err || String(e)))));
}

createInterface({ input: process.stdin }).on('line', async (line) => {
  if (!line.trim()) return;
  const answer = await handle(JSON.parse(line), task.workspace, runTests);
  if (answer) process.stdout.write(JSON.stringify(answer) + '\n');
});
