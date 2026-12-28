import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { readReport } from './report.mjs';
import { withSlot } from './slots.mjs';

const mount = (from, to) => ['--mount', `type=bind,source=${from},target=${to},readonly`];

/** Arguments of `docker run` for a container that has no network and limited resources. */
export const dockerRun = (task, extra, command) => [
  'run', '--rm', '--network', 'none', '--memory', task.memory ?? '3g', '--cpus', String(task.cpus ?? 3), ...extra, task.image, ...command
];

/**
 * Grades one patch (or the untouched code) in a fresh container. When the container itself fails (out of
 * memory, timeout), that says nothing about the patch, so there is one more try.
 */
export async function grade(task, patchFile, run = gradeOnce) {
  const report = await run(task, patchFile);
  return report.infrastructure ? run(task, patchFile) : report;
}

function gradeOnce(task, patchFile) {
  const mounts = [...mount(join(task.environmentDir, 'grader'), '/grader'), ...mount(task.testsDir, '/hidden')];
  if (patchFile) mounts.push(...mount(patchFile, '/patch'));
  const args = dockerRun(task, mounts, ['sh', '/grader/grade.sh']);
  return withSlot(() => new Promise((resolve) => {
    execFile('docker', args, { maxBuffer: 64 * 1024 * 1024, timeout: 600_000 }, (error, stdout, stderr) =>
      resolve(readReport(stdout, stderr, error?.message)));
  }));
}
