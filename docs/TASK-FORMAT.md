# Task format

A task is a folder. `examples/water-meter` is a complete one.

| File | What it is |
|---|---|
| `issue.md` | All that the agent sees, together with the code |
| `task.json` | Settings and the two lists of tests |
| `tests/` | Hidden tests. The agent never sees them |
| `solution/solution.patch` | The reference solution |
| `wrong/*.patch` | Plausible solutions, each with one mistake that the tests must catch |
| `environment/Dockerfile` | The image with the code and its dependencies |
| `environment/grader/grade.sh` | Runs in the container and prints the report |

## task.json

| Key | Meaning |
|---|---|
| `id`, `title` | The title is the heading of `issue.md` |
| `image` | Name of the Docker image |
| `environment` | Folder of the image, relative to the task |
| `memory`, `cpus` | Limits of a container, `3g` and `3` by default |
| `workspace.folder` | The folder of the repository that the agent gets |
| `workspace.target` | Where this folder is in the image |
| `workspace.testsFolder`, `workspace.testPattern` | Which files `run_tests` accepts |
| `workspace.command` | How `run_tests` runs the visible tests |
| `failToPass` | Tests that fail on the untouched code and must pass |
| `passToPass` | Tests that pass and must keep passing |

`node scripts/verify.mjs --task <folder> --record` fills in the last two from the untouched code.

## The grader

The container gets three read-only mounts: `/patch` (missing for the untouched code), `/hidden` and `/grader`.
The grader applies the patch, puts back everything an answer may not change, adds the hidden tests, runs all
of them and prints one line:

```
@@REPORT@@{"tests":{"file > name":"passed"},"messages":{"file > name":"why it failed"},"editedProtected":["path"]}
```

or, when there is nothing to judge, `@@REPORT@@{"error":"the patch does not apply"}`. Only this error counts
against the answer. Any other error, or no report at all, means that the container failed: it is tried once
more, and a model run stops instead of storing a failure that the model did not cause.
