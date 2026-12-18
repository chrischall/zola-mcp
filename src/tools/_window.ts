/** The optional `start` / `end` range of a ranged read: inclusive `YYYY-MM-DD` days. */
export interface DayWindow {
  start?: string;
  end?: string;
}

/**
 * Whether a range was asked for. A reversed one is refused: it contains no
 * day, so it would answer "nothing" when the truth is "asked wrongly".
 */
export function hasWindow({ start, end }: DayWindow): boolean {
  if (start !== undefined && end !== undefined && start > end) {
    throw new Error(`start (${start}) is after end (${end}); give the earlier day as start.`);
  }
  return start !== undefined || end !== undefined;
}
