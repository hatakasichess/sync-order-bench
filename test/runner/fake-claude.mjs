// Stands in for `claude` in runner.mjs, so that the runner can be tested without paying a model.
// The model name says what to do: solve, touch (a change that fixes nothing), nothing or limit.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

for await (const _ of process.stdin);
const model = process.argv[process.argv.indexOf('--model') + 1];
if (model === 'solve') execFileSync('git', ['apply', '--unsafe-paths', '-p1', process.env.FAKE_PATCH]);
if (model === 'touch') appendFileSync('meter/src/meter.mjs', '\n// looked at it\n');
const limit = model === 'limit';
console.log(JSON.stringify({
  type: 'result', subtype: 'success', is_error: limit, result: limit ? 'usage limit reached' : 'done',
  num_turns: 3, duration_ms: 60000, total_cost_usd: limit ? 0 : 0.1
}));
