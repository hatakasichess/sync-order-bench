const RULES = [
  ['an email address', /\b[\w.+-]+@(?!users\.noreply\.github\.com\b|anthropic\.com\b|example\.(?:com|org)\b)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/i],
  ['a path of a Windows computer', /\b[a-z]:[\\/]+(?:users|projects)/i],
  ['a home folder', /(?:^|[\s"'`(=])\/(?:c\/users|home|Users)\/[\w.-]+/m],
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['a token', /\b(?:sk-[\w-]{20,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|AKIA[0-9A-Z]{16}|eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,})/]
];
const PRIVATE_FILE = /^private\/|(?:^|\/)\.env(?:\.(?!example$)[^/]+)?$|\.(?:tar|tar\.gz|tgz|zip|pem|key)$/;
const NOREPLY = /@users\.noreply\.github\.com$|^noreply@(?:github|anthropic)\.com$/;

/** What must not be in a public commit. Returns one line per problem and never repeats a secret in it. */
export function findLeaks({ author, committer, message, files }) {
  const found = [];
  if (![author, committer].every((email) => NOREPLY.test(email.trim()))) found.push('the author or committer is not a noreply address');
  for (const { path, text } of [{ path: 'the message', text: message }, ...files]) {
    if (PRIVATE_FILE.test(path)) found.push(`${path}: a file that must stay private`);
    for (const [what, rule] of RULES) {
      const at = text.search(rule);
      if (at >= 0) found.push(`${path}:${text.slice(0, at + 1).split('\n').length}: ${what}`);
    }
  }
  return found;
}
