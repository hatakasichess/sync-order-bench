import { execFileSync } from 'node:child_process';

/** Turns the paths of `git diff --no-index base work` into the usual a/file and b/file. */
export const normalizeDiff = (diff) =>
  diff
    .replace(/^diff --git a\/(?:base|work)\/(.+) b\/(?:base|work)\/(.+)$/gm, 'diff --git a/$1 b/$2')
    .replace(/^(--- a|\+\+\+ b)\/(?:base|work)\//gm, '$1/');

/** What an answer changed: compares the folders base and work inside `dir`. Empty when nothing changed. */
export function diffFolders(dir) {
  try {
    execFileSync('git', ['-c', 'core.autocrlf=false', 'diff', '--no-index', '--no-color', '--exit-code', 'base', 'work'], { cwd: dir, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] });
    return '';
  } catch (e) {
    if (e.status !== 1) throw e; // 1 only means that there are differences
    return normalizeDiff(e.stdout.toString());
  }
}
