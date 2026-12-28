// Checks the task itself: the untouched code fails exactly the fail-to-pass tests, the reference solution
// passes everything three times in a row, and every wrong solution is rejected.
//   node scripts/verify.mjs [--record] [--only untouched|reference|wrong]
// --record writes failToPass / passToPass to task.json from the untouched code (all listed tests must
// then pass with the reference). Parts that are not written yet are reported, never skipped silently.
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { grade, judge, loadTask, pool, TASK_DIR } from './lib.mjs';

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const solution = join(TASK_DIR, 'solution', 'solution.patch');
const wrongDir = join(TASK_DIR, 'wrong');
const wrong = existsSync(wrongDir) ? readdirSync(wrongDir).filter((f) => f.endsWith('.patch')).sort() : [];

let jobs = [
  { type: 'untouched', name: 'untouched' },
  ...(existsSync(solution) ? [1, 2, 3].map((n) => ({ type: 'reference', name: `reference #${n}`, patch: solution })) : []),
  ...wrong.map((f) => ({ type: 'wrong', name: `wrong: ${f.replace('.patch', '')}`, patch: join(wrongDir, f) }))
];
if (only) jobs = jobs.filter((j) => j.type === only);
const reports = await pool(jobs.map((j) => () => grade(j.patch)));

let bad = 0;
const check = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); };
const task = loadTask();
const base = reports[jobs.findIndex((j) => j.type === 'untouched')];
if (args.includes('--record') && base && !base.error) {
  const all = Object.keys(base.tests).sort();
  task.failToPass = all.filter((t) => base.tests[t] !== 'passed');
  task.passToPass = all.filter((t) => base.tests[t] === 'passed');
  writeFileSync(join(TASK_DIR, 'task.json'), JSON.stringify(task, null, 2) + '\n');
}
const listed = new Set([...task.failToPass, ...task.passToPass]);
for (const [i, j] of jobs.entries()) {
  const report = reports[i];
  if (report.error) { check(false, `${j.name}: ${report.error}`); continue; }
  const unlisted = Object.keys(report.tests).filter((t) => !listed.has(t));
  if (unlisted.length) check(false, `${j.name}: ${unlisted.length} tests are not in task.json`);
  const v = judge(task, report);
  if (j.type === 'untouched') {
    check(v.failToPass[0] === 0 && v.broken.length === 0 && task.failToPass.length > 0,
      `untouched code: ${v.missedF2P.length} of ${task.failToPass.length} fail-to-pass tests fail, ${task.passToPass.length - v.broken.length} of ${task.passToPass.length} others pass`);
  } else if (j.type === 'reference') {
    check(v.solved, `${j.name}: ${v.failToPass.join('/')} fixed, ${v.broken.length} broken`);
    for (const t of [...v.missedF2P, ...v.broken]) console.log(`       ${t}\n         ${(report.messages[t] ?? '').slice(0, 300)}`);
  } else {
    check(!v.solved, `${j.name}: ${v.solved ? 'ACCEPTED' : 'rejected'} (${v.failToPass.join('/')} fixed, ${v.broken.length} broken)`);
    for (const t of [...v.missedF2P, ...v.broken]) console.log(`       - ${t}`);
  }
  if (report.editedReleased.length) console.log(`       note: edits to released migrations were ignored: ${report.editedReleased.join(', ')}`);
}
if (!only || only === 'reference') if (!existsSync(solution)) check(false, 'reference solution: not written yet');
if (!only || only === 'wrong') if (!wrong.length) check(false, 'wrong solutions: not written yet');
console.log(bad ? `\n${bad} problem(s)` : '\nThe task is consistent.');
process.exit(bad ? 1 : 0);
