/** The part of a stored attempt that may be published: numbers, no code, no names of hidden tests. */
export const publicNumbers = (r) => ({
  model: r.model,
  attempt: r.attempt,
  started: r.started,
  solved: r.solved,
  fixed: r.failToPass[0],
  toFix: r.failToPass[1],
  broken: r.broken.length,
  turns: r.turns,
  minutes: r.minutes,
  costUsd: r.costUsd === null ? null : Math.round(r.costUsd * 100) / 100,
  stopped: r.stopped
});

/** The range that a pass rate can plausibly have after so few attempts (Wilson score, 95%). */
export function wilson(solved, n, z = 1.96) {
  if (n === 0) return [0, 1];
  const p = solved / n, z2 = z * z;
  const middle = p + z2 / (2 * n);
  const half = z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n));
  return [Math.max(0, (middle - half) / (1 + z2 / n)), Math.min(1, (middle + half) / (1 + z2 / n))];
}

const range = (values, digits, unit = '') => {
  const known = values.filter((v) => v !== null);
  if (!known.length) return 'unknown';
  const [lo, hi] = [Math.min(...known), Math.max(...known)].map((v) => v.toFixed(digits));
  return `${unit}${lo === hi ? lo : `${lo}–${hi}`}`;
};

/** A Markdown table with one row per model. */
export function table(numbers) {
  const rows = [...new Set(numbers.map((r) => r.model))].sort().map((model) => {
    const mine = numbers.filter((r) => r.model === model);
    const solved = mine.filter((r) => r.solved).length;
    const [lo, hi] = wilson(solved, mine.length).map((x) => Math.round(x * 100));
    return `| ${model} | ${solved} of ${mine.length} | ${lo}–${hi}% | ${range(mine.map((r) => r.minutes), 1)} | ${range(mine.map((r) => r.costUsd), 2, '$')} |`;
  });
  return ['| Model | Solved | 95% range of the pass rate | Minutes | Cost |', '|---|---|---|---|---|', ...rows].join('\n');
}
