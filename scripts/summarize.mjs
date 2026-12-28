// Prints the results table from a stored run.   node scripts/summarize.mjs [results/results.json]
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { table } from './lib/results.mjs';
import { ROOT } from './lib/task.mjs';

const file = process.argv[2] ?? join(ROOT, 'results', 'results.json');
if (!existsSync(file)) {
  console.log('No model has been run yet.');
} else {
  console.log(table(JSON.parse(readFileSync(file, 'utf8'))));
}
