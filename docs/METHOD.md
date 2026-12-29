# Method

## What the task tests

Whether an agent can find one cause behind several symptoms. The server changes finished results step by step,
in the order in which events arrive. The issue shows one symptom and states one rule. It does not list the
other places where the same cause does damage.

Three earlier tasks of the same author described the symptoms in detail. In their final version, three models
solved all of them, with one attempt each. This task is an attempt to be harder while everything the tests check
can still be decided from the issue and the present behaviour of the code.

## Hidden tests

- **A model of the right answer.** A separate program computes the expected state from the set of events. It
  does not know when they arrived, so the order cannot matter in it.
- **The model is checked against the real code.** When no event is late, the untouched code is right. The
  model has to agree with it on random histories, and these tests stay in the set as pass-to-pass tests.
- **Random histories and deliveries.** Everything comes from a seed, so a failure can be repeated.
- **Single stories.** One for each place where a plausible solution goes wrong.
- **An upgrade.** The answer is installed on a database that already has data.
- **A clock under control.** The tests move the time of the whole database. They do not edit rows to pretend
  that days have passed.

## Before a model sees the task

`scripts/verify.mjs` has to accept it: see the README. Every hidden test was also traced to a sentence of the
issue or to present behaviour. Tests that could not be traced were changed, not the issue.

## Model runs

`scripts/run-models.mjs` gives a model the issue and a copy of the code without git history. The model has
file tools that cannot leave that copy, and one tool that runs the visible tests. It has no shell and no web
access. An answer is graded in a new container without network. Changes to protected files are undone first.

Every finished attempt is stored and none is repeated because of its result. If Docker or the command line
client fails, or the account reaches a usage limit, the attempt is not counted and the run stops. Five attempts say little about a pass rate, so the
results table shows its 95% range next to the count.

## Limits

- The task is private, so nobody else can repeat the runs. The example shows only that the scripts work.
- An agent wrote the issue, the tests, the reference solution and the wrong solutions. A mistake they share
  would not be noticed by the checks above.
- All tested models are to come from one company, which also made the agent that built the task.
