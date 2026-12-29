# Results

Runs of 29 December 2026 with Claude Code 2.1.354. The numbers of every attempt are in
[`results/results.json`](../results/results.json). The answers contain the code of a private app and stay private.

| Model | Solved | 95% range of the pass rate | Minutes | Cost |
|---|---|---|---|---|
| claude-haiku-5-5 | 0 of 5 | 0–43% | 7.4–11.6 | $0.20–0.31 |
| claude-opus-5-6 | 3 of 3 | 44–100% | 8.5–12.5 | $1.99–2.22 |
| claude-sonnet-5-6 | 5 of 5 | 57–100% | 6.5–13.5 | $0.85–0.94 |

Cost is what Claude Code reports at list prices. An attempt could cost at most $3 (the last one of Opus:
$2.80), and no attempt reached its limit.

## What this shows

- **The task separates Haiku from the other two models.** The ranges of Haiku and Sonnet do not overlap.
- **It is not hard for Sonnet and Opus.** They solved it in 8 of 8 attempts, so the task says nothing about which of
  the two is better.
- Three earlier tasks of the same author did not separate the three models at all.

## Why Haiku failed

Every attempt of Haiku found the common cause, rebuilt the results from the stored events and fixed the example
from the issue. The two best ones pass all 19 fail-to-pass tests. All five failed on what had to stay as it was.

| Mistake | Attempts |
|---|---|
| Events that are too old are all moved to the same moment. The answers then order them by id and lose the real order, which the present code keeps | 5 of 5 |
| A limit in days is still counted from the moment of the call, so an event that arrives late is treated differently after all | 3 of 5 |
| Results that the present code keeps for good disappear after a few days | 1 of 5 |
| An existing test that no longer passed was edited. With the original test, the answer fails | 1 of 5 |

Attempts can have more than one mistake. The first mistake alone decided one attempt.

**Is it the model or the task?** The issue has a sentence for the first case and a general rule for the second.
For the first mistake, one answer describes the change of order as a trade-off, and another says that it did not check this
requirement. All five report that all tests pass, which was true of the tests that they could see and, in one
case, had edited. So these are failures of the models, not gaps in the issue.

## Are the accepted answers right?

All eight were run once more on 195 new random histories that are not part of the hidden tests. In 75 of them the state was
compared after every call, not only at the end. All of them passed. The reference solution passes as well.

This check covers the same rules as the hidden tests. Something that neither of them looks at could still be
wrong. One such place is known: the accepted answers also change when a reminder is sent, and say so. No test
looks at it.

## Attempts that do not count

In addition, two attempts stopped because the account reached its usage limit. That says nothing about the models, so they
were run again. They cost $0.95, which is not in the table.

The plan was five attempts per model with a limit of $14 for everything. After the first attempt of each model,
it was clear that this would not be enough for Opus. Haiku and Sonnet then got their five attempts, and Opus
got the rest of the money.

## Limits

- All three models are from one company, and one of them, Claude Opus 5.6, built the task and wrote this analysis.
- Five attempts, and three for Opus, leave wide ranges.
- One task shows how models do on this task, not on offline sync in general.
