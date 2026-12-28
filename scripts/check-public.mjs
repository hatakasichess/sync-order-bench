// Looks through every commit that is about to be pushed, not only the latest files, for things that must
// not be public: files of the private task, secrets, email addresses and paths of the author's computer.
//   node scripts/check-public.mjs [range]      default: origin/main..HEAD
import { execFileSync } from 'node:child_process';
import { findLeaks } from './lib/leaks.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
const range = process.argv[2] ?? 'origin/main..HEAD';
const commits = git('rev-list', '--reverse', range).split('\n').filter(Boolean);

let bad = 0;
for (const commit of commits) {
  const [author, committer, message] = git('show', '-s', '--format=%ae%x00%ce%x00%B', commit).split('\0');
  // Every file as it is in this commit, when the commit touches it: a later removal does not help.
  const files = git('diff-tree', '--root', '--no-commit-id', '-r', '-z', '--name-only', '--diff-filter=d', commit).split('\0').filter(Boolean)
    .map((path) => ({ path, text: git('show', `${commit}:${path}`) }));
  for (const leak of findLeaks({ author, committer, message, files })) {
    bad++;
    console.log(`${commit.slice(0, 7)}  ${leak}`);
  }
}
console.log(bad ? `${bad} problem(s): do not push` : `${commits.length} commit(s) checked, nothing private found`);
process.exit(bad ? 1 : 0);
