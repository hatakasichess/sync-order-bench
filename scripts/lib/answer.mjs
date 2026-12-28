/** Ways to stop that belong to the attempt itself: the model used up what it was given. */
const LIMITS = ['error_max_budget_usd', 'error_max_turns'];

/**
 * Reads the JSON that Claude Code prints. `noAnswer` means that the client failed, not the model: no login,
 * a usage limit of the account, an API error. Such an attempt must not be stored as a failure of the model.
 */
export function readAnswer(stdout, stderr = '') {
  let answer;
  try {
    const parsed = JSON.parse(stdout);
    answer = Array.isArray(parsed) ? parsed.find((m) => m.type === 'result') : parsed;
  } catch { /* no JSON: handled below */ }
  if (!answer) return { is_error: true, noAnswer: true, result: (stderr || stdout).trim().slice(-500) };
  return { ...answer, noAnswer: Boolean(answer.is_error) && !LIMITS.includes(answer.subtype) };
}
