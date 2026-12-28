import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
/** The task itself is not published: code of a private app, hidden tests, reference, wrong patches. */
export const PRIVATE = join(ROOT, 'private');
export const TASK_DIR = join(PRIVATE, 'task');
export const IMAGE = 'sync-order-base:c202ec6';

export function loadTask() {
  const file = join(TASK_DIR, 'task.json');
  return { failToPass: [], passToPass: [], ...(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}) };
}

/**
 * Grades one patch (or the untouched code) in a fresh container without network. No report means that the
 * container itself failed (out of memory, timeout), which says nothing about the patch: one more try.
 */
export async function grade(patchFile) {
  const report = await gradeOnce(patchFile);
  return report.error && !report.error.startsWith('the patch does not apply') ? gradeOnce(patchFile) : report;
}

function gradeOnce(patchFile) {
  const args = ['run', '--rm', '--network', 'none', '--memory', '3g', '--cpus', '3'];
  const mount = (from, to) => args.push('--mount', `type=bind,source=${from},target=${to},readonly`);
  mount(join(PRIVATE, 'environment', 'grade.sh'), '/grade.sh');
  mount(join(PRIVATE, 'environment', 'report.ts'), '/report.ts');
  mount(join(TASK_DIR, 'tests', 'supabase', 'tests', 'hidden'), '/hidden');
  if (patchFile) mount(patchFile, '/patch');
  args.push(IMAGE, 'sh', '/grade.sh');
  return new Promise((resolve) => {
    execFile('docker', args, { maxBuffer: 64 * 1024 * 1024, timeout: 300_000 }, (error, stdout, stderr) => {
      const line = stdout.split('\n').find((l) => l.startsWith('@@REPORT@@'));
      if (!line) return resolve({ error: `no report: ${(stderr || error?.message || '').slice(-800)}` });
      const report = JSON.parse(line.slice('@@REPORT@@'.length));
      resolve(report.error ? { error: `${report.error}: ${stderr.slice(-800)}` } : report);
    });
  });
}

/** Solved: every fail-to-pass test passes and nothing else broke. */
export function judge(task, report) {
  if (report.error) return { solved: false, error: report.error, failToPass: [0, task.failToPass.length], missedF2P: [], broken: [] };
  const ok = (id) => report.tests[id] === 'passed';
  const missedF2P = task.failToPass.filter((id) => !ok(id));
  const broken = task.passToPass.filter((id) => !ok(id));
  return {
    solved: task.failToPass.length > 0 && missedF2P.length === 0 && broken.length === 0,
    failToPass: [task.failToPass.length - missedF2P.length, task.failToPass.length],
    missedF2P,
    broken
  };
}

/** Runs jobs a few at a time. A container needs up to 3 GB, so two is the default limit. */
export async function pool(jobs, size = Number(process.env.JOBS ?? 2)) {
  const results = new Array(jobs.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, jobs.length) }, async () => {
      while (next < jobs.length) {
        const i = next++;
        results[i] = await jobs[i]();
      }
    })
  );
  return results;
}
