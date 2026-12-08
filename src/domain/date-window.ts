export interface DateRange { earliest: string; latest: string; precision: 'day' | 'month' | 'year' }
export function dateRange(value: string): DateRange | null {
  const iso = value.match(/^\d{4}(?:-\d{2})?(?:-\d{2})?$/)?.[0];
  if (!iso) return null;
  const [year, month, day] = iso.split('-').map(Number);
  if (month && (month < 1 || month > 12)) return null;
  const days = month ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 31;
  if (day && (day < 1 || day > days)) return null;
  return { earliest: `${year}-${String(month ?? 1).padStart(2, '0')}-${String(day ?? 1).padStart(2, '0')}`,
    latest: `${year}-${String(month ?? 12).padStart(2, '0')}-${String(day ?? days).padStart(2, '0')}`,
    precision: day ? 'day' : month ? 'month' : 'year' };
}
export function withinWindow(range: DateRange, start: string, end: string): 'supported' | 'unknown' | 'contradicted' {
  if (range.latest < start || range.earliest > end) return 'contradicted';
  if (range.earliest >= start && range.latest <= end) return 'supported';
  return 'unknown';
}
export function seedDate(text: string): DateRange | null {
  // Only a date attached to the seed event, never fetched_at or a subsequent Series A.
  const clause = text.match(/(?<!pre[- ])\bseed\b[^.;]*?(\d{4}(?:-\d{2}(?:-\d{2})?)?)/i);
  if (!clause) return null;
  const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const month = monthNames.findIndex(m => new RegExp(`\\b${m}\\w*`, 'i').test(clause[0]));
  return dateRange(clause[1].length === 4 && month >= 0 ? `${clause[1]}-${String(month + 1).padStart(2, '0')}` : clause[1]);
}
