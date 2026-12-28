/**
 * Water use of one household, from the readings of its meter.
 *
 * A reading is { id, at, value }: `at` is an ISO time in UTC, `value` is what the meter shows, in litres.
 * The water used between two readings belongs to the month of the later one. A value lower than the one
 * before it means that the meter was replaced, and the new one started from 0.
 */
export class WaterMeter {
  #seen = new Set();
  #last = null;
  #months = {};

  /** Stores the readings that a phone sends. A reading that was already sent is ignored. */
  record(readings) {
    for (const reading of readings) {
      if (this.#seen.has(reading.id)) continue;
      this.#seen.add(reading.id);
      if (this.#last) {
        const used = reading.value >= this.#last.value ? reading.value - this.#last.value : reading.value;
        const month = reading.at.slice(0, 7);
        this.#months[month] = (this.#months[month] ?? 0) + used;
      }
      this.#last = reading;
    }
  }

  /** Litres used, per month: { "2026-11": 5200 }. */
  usage() {
    return { ...this.#months };
  }
}
