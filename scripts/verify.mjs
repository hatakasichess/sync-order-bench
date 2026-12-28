// Checks a task itself: the untouched code fails exactly the fail-to-pass tests, the reference solution
// passes everything three times in a row, and every wrong solution is rejected.
//   node scripts/verify.mjs [--task examples/water-meter] [--only untouched|reference|wrong] [--record]
// --record writes failToPass / passToPass to task.json from the untouched code.
// Parts that do not exist yet are reported as problems, never skipped silently.
import { option, flag } from './lib/options.mjs';
import { grade } from './lib/grade.mjs';
import { judge, record } from './lib/judge.mjs';
import { loadTask, saveLists } from './lib/task.mjs';

const task = loadTask(option('task'));
const only = option('only');

let jobs = [
  { type: 'untouched', name: 'untouched' },
  ...(task.solution ? [1, 2, 3].map((n) => ({ type: 'reference', name: `reference #${n}`, patch: task.solution })) : []),
  ...task.wrong.map((w) => ({ type: 'wrong', name: `wrong: ${w.name}`, patch: w.file }))
];
if (only) jobs = jobs.filter((j) => j.type === only);
// All at once: lib/slots.mjs limits how many containers really run.
const reports = await Promise.all(jobs.map(async (j) => {
  const report = await grade(task, j.patch);
  console.error(`done: ${j.name}`);
  return report;
}));

let bad = 0;
const check = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); };
const base = reports[jobs.findIndex((j) => j.type === 'untouched')];
if (flag('record') && base && !base.error) {
  Object.assign(task, record(base));
  saveLists(task, task);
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
    for (const t of [...v.missedF2P, ...v.broken]) console.log(`       ${t}\n         ${(report.messages[t] ?? '').split('\n')[0].slice(0, 200)}`);
  } else {
    check(!v.solved, `${j.name}: ${v.solved ? 'ACCEPTED' : 'rejected'} (${v.failToPass.join('/')} fixed, ${v.broken.length} broken)`);
    for (const t of [...v.missedF2P, ...v.broken]) console.log(`       - ${t}`);
  }
  if (report.editedProtected.length) console.log(`       note: edits to protected files were ignored: ${report.editedProtected.join(', ')}`);
}
if ((!only || only === 'reference') && !task.solution) check(false, 'reference solution: not written yet');
if ((!only || only === 'wrong') && !task.wrong.length) check(false, 'wrong solutions: not written yet');
console.log(bad ? `\n${bad} problem(s)` : '\nThe task is consistent.');
process.exit(bad ? 1 : 0);
