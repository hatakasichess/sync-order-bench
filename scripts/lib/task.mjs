import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
/** The real task is not published. The default works only where its files are. */
export const DEFAULT_TASK = join('private', 'task');

/** Opens a task folder. docs/TASK-FORMAT.md describes what is in it. */
export function loadTask(folder = DEFAULT_TASK) {
  const dir = resolve(ROOT, folder);
  const file = join(dir, 'task.json');
  if (!existsSync(file)) throw new Error(`no task in ${folder}: task.json is missing`);
  const task = { failToPass: [], passToPass: [], ...JSON.parse(readFileSync(file, 'utf8')) };
  for (const key of ['id', 'image', 'environment', 'workspace']) if (!task[key]) throw new Error(`${folder}/task.json has no "${key}"`);
  const solution = join(dir, 'solution', 'solution.patch');
  const wrongDir = join(dir, 'wrong');
  return {
    ...task,
    dir,
    environmentDir: resolve(dir, task.environment),
    testsDir: join(dir, 'tests'),
    issueFile: join(dir, 'issue.md'),
    solution: existsSync(solution) ? solution : null,
    wrong: existsSync(wrongDir)
      ? readdirSync(wrongDir).filter((f) => f.endsWith('.patch')).sort().map((f) => ({ name: f.replace(/\.patch$/, ''), file: join(wrongDir, f) }))
      : []
  };
}

/** Writes the two lists of tests and keeps the rest of task.json. */
export function saveLists(task, { failToPass, passToPass }) {
  const file = join(task.dir, 'task.json');
  writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), failToPass, passToPass }, null, 2) + '\n');
}
