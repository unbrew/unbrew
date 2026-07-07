const DIVISIONS: { amount: number; unit: Intl.RelativeTimeFormatUnit }[] = [
  { amount: 60, unit: 'seconds' },
  { amount: 60, unit: 'minutes' },
  { amount: 24, unit: 'hours' },
  { amount: 7, unit: 'days' },
  { amount: 4.34524, unit: 'weeks' },
  { amount: 12, unit: 'months' },
  { amount: Number.POSITIVE_INFINITY, unit: 'years' },
];

const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/**
 * Formats a timestamp as a human-readable distance from now, e.g.
 * "2 minutes ago", "Yesterday", "Last week".
 *
 * @param timestamp epoch milliseconds of the moment to describe.
 * @returns the capitalized relative-time phrase.
 */
export function relativeTime(timestamp: number): string {
  let duration = (timestamp - Date.now()) / 1000;

  for (const division of DIVISIONS) {
    if (Math.abs(duration) < division.amount) {
      const phrase = formatter.format(Math.round(duration), division.unit);
      return phrase.charAt(0).toUpperCase() + phrase.slice(1);
    }
    duration /= division.amount;
  }

  return '';
}
