const MARK = '@@REPORT@@';

/** Finds the JSON report of the grader in the output of a container. */
export function readReport(stdout, stderr = '', failure = '') {
  const line = stdout.split('\n').find((l) => l.startsWith(MARK));
  const log = (stderr || failure).slice(-800);
  if (!line) return { error: `no report: ${log}`, infrastructure: true };
  let report;
  try {
    report = JSON.parse(line.slice(MARK.length));
  } catch {
    return { error: 'the report is cut off', infrastructure: true };
  }
  // A patch that does not apply is the fault of the answer. A run without a report is not.
  if (report.error) return { error: `${report.error}: ${log}`, infrastructure: report.error !== 'the patch does not apply' };
  return { editedProtected: [], ...report };
}
