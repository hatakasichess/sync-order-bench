// Gives a task to models through Claude Code and grades the answers with the hidden tests. This costs money.
//   node scripts/run-models.mjs --total 14 [--task folder] [--models a,b] [--attempts 5] [--each 3] [--at-once 2] [--dry-run]
// A model gets a clean copy of the repository without git history, the issue text, file tools confined to
// that copy and `run_tests`. No shell, no web, no user settings. Uses your Claude Code account.
// Every finished attempt is stored at once and never repeated or replaced.
//   --total: the limit of the whole run in USD, with everything spent before. Required.
//   --each:  the limit of one attempt in USD
// Answers contain the code of the task, so they stay next to it, in <task>/results. Only numbers go to
// results/results.json, and only for the default task.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readAnswer } from './lib/answer.mjs';
import { Budget, rounds, spentOn } from './lib/budget.mjs';
import { grade } from './lib/grade.mjs';
import { judge } from './lib/judge.mjs';
import { flag, option } from './lib/options.mjs';
import { diffFolders } from './lib/patch.mjs';
import { publicNumbers } from './lib/results.mjs';
import { DEFAULT_TASK, loadTask, ROOT } from './lib/task.mjs';

const folder = option('task', DEFAULT_TASK);
const task = loadTask(folder);
const models = option('models', 'claude-haiku-5-5,claude-sonnet-5-6,claude-opus-5-6').split(',');
const each = Number(option('each', 3));
const RUNS = process.env.RUNS ?? join(tmpdir(), 'bench-runs');
const patches = join(task.dir, 'results', 'patches');
const fullFile = join(task.dir, 'results', 'results.json');
const uncountedFile = join(task.dir, 'results', 'uncounted.json');
const read = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []);
const stored = () => read(fullFile);

const queue = rounds(models, Number(option('attempts', 5)), stored());
const budget = new Budget({ total: Number(option('total', 0)), each, spent: spentOn([...stored(), ...read(uncountedFile)], each) });
console.log(`${queue.length} attempts to do, $${budget.spent.toFixed(2)} already spent, at most $${budget.total} in all`);
if (flag('dry-run')) process.exit(0);

for (const d of [RUNS, patches]) mkdirSync(d, { recursive: true });
const { folder: source, target } = task.workspace;
const snapshot = execFileSync('docker', ['run', '--rm', '--network', 'none', task.image, 'tar', '-C', target, '-cf', '-', '.'], { maxBuffer: 1 << 26 });
const unpack = (dir) => {
  mkdirSync(join(dir, source), { recursive: true });
  execFileSync('tar', ['-xf', '-'], { cwd: join(dir, source), input: snapshot });
};

function askModel(model, prompt, cwd, mcpConfig) {
  const args = [
    '-p', '--model', model, '--restricted', '--strict-mcp-config', '--mcp-config', mcpConfig,
    '--tools', 'Read,Edit,Write,Grep,Glob', '--allowedTools', 'Read,Edit,Write,Grep,Glob,mcp__repo__run_tests',
    '--output-format', 'json', '--no-session-persistence', '--max-budget-usd', String(each)
  ];
  return new Promise((resolve) => {
    const p = spawn('claude', args, { cwd, shell: process.platform === 'win32', windowsHide: true, env: { ...process.env, MCP_TOOL_TIMEOUT: '900000' } });
    let out = '', err = '';
    const timer = setTimeout(() => p.kill(), 60 * 60_000);
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('close', () => {
      clearTimeout(timer);
      resolve(readAnswer(out, err));
    });
    p.stdin.end(prompt);
  });
}

async function attempt({ model, attempt: n }) {
  const dir = mkdtempSync(join(RUNS, 'r-'));
  for (const copy of ['base', 'work']) unpack(join(dir, copy));
  const mcp = join(dir, 'mcp.json');
  writeFileSync(mcp, JSON.stringify({
    mcpServers: { repo: { command: process.execPath, args: [join(ROOT, 'scripts', 'run-tests-tool.mjs'), task.dir, join(dir, 'work')], timeout: 900_000 } }
  }));
  const prompt = `Fix the following issue in the repository in the current directory. Change the code itself, not only describe the change. The run_tests tool runs the existing tests.\n\n${readFileSync(task.issueFile, 'utf8')}`;
  const started = new Date().toISOString();
  const answer = await askModel(model, prompt, join(dir, 'work'), mcp);
  writeFileSync(join(dir, 'answer.json'), JSON.stringify(answer, null, 2));

  const diff = diffFolders(dir);
  const patchFile = join(patches, `${model}.${n}.patch`);
  writeFileSync(patchFile, diff);
  const report = diff ? await grade(task, patchFile) : { error: 'no changes' };
  const verdict = judge(task, report);
  return {
    model, attempt: n, started, ...verdict,
    ungraded: report.infrastructure ?? false,
    editedProtected: report.editedProtected ?? [],
    messages: Object.fromEntries([...verdict.missedF2P, ...verdict.broken].map((t) => [t, report.messages?.[t] ?? ''])),
    turns: answer.num_turns ?? null,
    minutes: answer.duration_ms ? Math.round(answer.duration_ms / 6000) / 10 : null,
    costUsd: answer.total_cost_usd ?? null,
    stopped: answer.is_error ? String(answer.subtype ?? 'error') : null,
    noAnswer: answer.noAnswer,
    summary: String(answer.result ?? ''),
    run: dir
  };
}

function store(result) {
  const all = [...stored(), result].sort((a, b) => a.model.localeCompare(b.model) || a.attempt - b.attempt);
  writeFileSync(fullFile, JSON.stringify(all, null, 2) + '\n');
  if (folder !== DEFAULT_TASK) return;
  mkdirSync(join(ROOT, 'results'), { recursive: true });
  writeFileSync(join(ROOT, 'results', 'results.json'), JSON.stringify(all.map(publicNumbers), null, 2) + '\n');
}

await Promise.all(Array.from({ length: Number(option('at-once', 2)) }, async () => {
  while (queue.length) {
    if (!budget.start()) {
      if (budget.exhausted) return console.log(`stopped at the limit: $${budget.spent.toFixed(2)} spent, ${queue.length} attempts left`);
      await new Promise((r) => setTimeout(r, 5000));
      continue;
    }
    const job = queue.shift();
    const r = await attempt(job);
    budget.finish(r.costUsd);
    if (r.noAnswer || r.ungraded) {
      // Claude Code, the account or Docker failed. That is not a result of the model, so only
      // its cost is stored, for the total, and the run stops.
      writeFileSync(uncountedFile, JSON.stringify([...read(uncountedFile), { ...job, costUsd: r.costUsd, reason: r.noAnswer ? r.summary : r.error, run: r.run }], null, 2) + '\n');
      console.log(`not counted  ${job.model} #${job.attempt}: ${r.noAnswer ? r.summary : r.error}\n             files: ${r.run}`);
      queue.length = 0;
      return;
    }
    store(r);
    console.log(`${r.solved ? 'SOLVED' : 'failed'}  ${job.model} #${job.attempt}  ${r.failToPass.join('/')} fixed, ${r.broken.length} broken, ${r.minutes} min, $${r.costUsd?.toFixed(2)}${r.stopped ? `, ${r.stopped}` : ''}${r.error ? `, ${r.error.slice(0, 200)}` : ''}; total $${budget.spent.toFixed(2)}`);
  }
}));
