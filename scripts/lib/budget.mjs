/**
 * Keeps a run of paid attempts under a total. An attempt starts only when what is already spent, what the
 * running attempts may still cost and its own limit fit together.
 */
export class Budget {
  constructor({ total, each, spent = 0 }) {
    if (!(total > 0) || !(each > 0)) throw new Error('total and each must be more than 0');
    Object.assign(this, { total, each, spent, running: 0 });
  }
  /** Reserves one attempt. False: not now, or never when nothing is running. */
  start() {
    if (this.spent + (this.running + 1) * this.each > this.total + 1e-9) return false;
    this.running++;
    return true;
  }
  finish(cost) {
    this.running--;
    this.spent += cost ?? this.each; // an unknown cost counts as the whole limit
  }
  get exhausted() {
    return this.running === 0 && this.spent + this.each > this.total + 1e-9;
  }
}

/** Attempts that are not stored yet, in rounds: one per model, so that a run that stops early is balanced. */
export function rounds(models, attempts, stored) {
  const queue = [];
  for (let attempt = 1; attempt <= attempts; attempt++) {
    for (const model of models) if (!stored.some((r) => r.model === model && r.attempt === attempt)) queue.push({ model, attempt });
  }
  return queue;
}

/** What earlier attempts cost. An attempt that was interrupted and not counted as a result still cost money. */
export const spentOn = (attempts, each) => attempts.reduce((sum, a) => sum + (a.costUsd ?? each), 0);
