/** Month strings are YYYY-MM; "present" means ongoing. */
export type Month = string;

export function monthToDate(value: Month | 'present'): Date {
  if (value === 'present') return new Date();
  const [year, month] = value.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, 1);
}

export function formatMonth(value: Month | 'present'): string {
  if (value === 'present') return 'present';
  return monthToDate(value).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

export function formatRange(start: Month, end: Month | 'present'): string {
  return `${formatMonth(start)} – ${formatMonth(end)}`;
}

export function formatDay(date: Date): string {
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Fractional year, used to position bars on the timeline. */
export function toYearFraction(value: Month | 'present'): number {
  const d = monthToDate(value);
  return d.getFullYear() + d.getMonth() / 12;
}
