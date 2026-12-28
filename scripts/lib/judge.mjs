/**
 * Compares a report with the task's lists. Solved: every fail-to-pass test passes and nothing else broke.
 * A test that is missing from the report counts as failed.
 */
export function judge(task, report) {
  const empty = { missedF2P: [], broken: [] };
  if (report.error) return { solved: false, error: report.error, failToPass: [0, task.failToPass.length], ...empty };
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

/** Sorts the tests of the untouched code into the two lists of task.json. */
export function record(report) {
  const all = Object.keys(report.tests).sort();
  return {
    failToPass: all.filter((t) => report.tests[t] !== 'passed'),
    passToPass: all.filter((t) => report.tests[t] === 'passed')
  };
}
