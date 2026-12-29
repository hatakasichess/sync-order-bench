# sync-order-bench

A coding-agent benchmark task about offline sync. A learner uses two phones, one of them offline. The same
events must give the same streak, review schedule and XP, whatever order they arrive in.

**Result:** Claude Haiku 5.5 solved it in 0 of 5 attempts, Claude Sonnet 5.6 in 5 of 5 and Claude Opus 5.6 in
3 of 3. The task separates Haiku from the other two, but it is not hard for them.

## The task

The task is a real defect in a private learning app. The server changes finished results step by step, in the
order in which events arrive. The issue shows one symptom and states one rule; the agent has to find the
other places where the same cause does damage. An answer is a new Postgres migration.

The code of the app, the issue, the hidden tests and the solutions are **not published**: the code is private,
and a published solution would end the use of the task. What is public:

| | |
|---|---|
| [`scripts/`](scripts) | The verifier, the model runner and the check before a push |
| [`examples/water-meter/`](examples/water-meter) | A small complete task about the same kind of defect, with its solution |
| [`docs/RESULTS.md`](docs/RESULTS.md), [`results/`](results) | The analysis of the runs, and the numbers of every attempt |
| [`docs/METHOD.md`](docs/METHOD.md) | How the tests and the model runs work, and their limits |
| [`docs/TASK-FORMAT.md`](docs/TASK-FORMAT.md) | What is in a task folder |

The example was written for this repository. It is easy, and its solution is public, so it measures nothing.
It shows that the scripts work.

## Try it

You need Node 22 or later and Docker.

```sh
npm test                  # tests of the scripts, no Docker needed
npm run example:build
npm run example:verify
npm run example:runner    # the model runner, with a free stand-in for the model
```

## What the verifier checks

No model sees a task before `scripts/verify.mjs` accepts it:

- the untouched code fails every fail-to-pass test and passes all the others,
- the reference solution passes everything, three times in a row,
- every wrong solution is rejected. Each of them is a plausible answer with one mistake.

| Task | Fail-to-pass tests | Other tests | Reference | Wrong solutions rejected |
|---|---|---|---|---|
| sync-order (private) | 19 | 59 | 3 of 3 | 11 of 11 |
| water-meter (example) | 4 | 5 | 3 of 3 | 4 of 4 |

CI repeats the second row on every push. The first row comes from a run on the author's computer on
29 December 2026.

## Results

29 December 2026, Claude Code with file tools and the visible tests, no shell and no web access:

| Model | Solved | 95% range of the pass rate | Minutes | Cost |
|---|---|---|---|---|
| claude-haiku-5-5 | 0 of 5 | 0–43% | 7.4–11.6 | $0.20–0.31 |
| claude-opus-5-6 | 3 of 3 | 44–100% | 8.5–12.5 | $1.99–2.22 |
| claude-sonnet-5-6 | 5 of 5 | 57–100% | 6.5–13.5 | $0.85–0.94 |

Opus has fewer attempts because one more could have passed the spending limit of $14. Every answer of Haiku
fixed the example from the issue but changed something that had to stay as it was. [`docs/RESULTS.md`](docs/RESULTS.md) has the analysis:
why the answers failed, whether that was the fault of the model or the task, and a second check of the
accepted answers.

## How it was built

Almost all of the work was done by coding agents (Claude Code).

- **The author** started the project, kept the draft of the issue unchanged after a review, and decided
  what is published, that Claude writes the reference solution too, and how much the model runs may cost.
- **Claude** reproduced the defect in a copy of the app, and wrote the issue, the environment, the hidden
  tests, the reference solution, the wrong solutions, the scripts, the example and these documents. It also
  ran the models and analysed their answers.

No person has reviewed the reference solution or the hidden tests line by line. The checks above are the
evidence that they fit together. [Limits](docs/METHOD.md#limits) says what they cannot show.

## License

MIT, see [LICENSE](LICENSE).
