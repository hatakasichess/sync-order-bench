# sync-order-bench

A coding-agent benchmark task about offline sync. A learner uses two devices, one of them offline. The same events must give the same streak, review schedule and XP whatever order they arrive in.

**Status:** In progress. The environment and the hidden tests exist, the reference solution does not. No model has been run and there are no results yet.

## Goals

- Hidden tests replay the same events in different orders and compare the final state.
- At least five attempts per model, with an analysis of each failure.
- The reference solution and hidden tests are not published, so the task stays usable.

## What is in this repository

The task is built on a real defect in a private app, so its code, the hidden tests and the solutions are not here. `scripts/verify.mjs` is the check that the task has to pass before any model sees it:

- the untouched code fails every fail-to-pass test and passes all the others,
- the reference solution passes everything, three times in a row,
- every wrong solution is rejected.

It needs the private files, so it does not run from this repository alone.

## How it was built

Work in progress, as of 29 December 2026:

- Coding agents (Claude Code) reproduced the defect in a copy of the app, and wrote the environment, the hidden tests and the scripts.
- Claude also drafted the issue text, at the author's request, and reviewed it against the hidden tests. The author has not approved the final text yet.
- The reference solution and the analysis of model failures do not exist yet. This section will say who wrote them.

## License

MIT, see [LICENSE](LICENSE).
