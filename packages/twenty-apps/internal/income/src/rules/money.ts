import type { RateLookup } from './fx';
import { isRetainerRunning, OPEN_STAGES } from './rules';
import type { Deal, Money, Payment, Retainer } from './types';

export function toUsd(m: Money, rate: number | null): number | null {
  if (m.currency === 'USD') return m.amount;
  if (m.currency !== 'PKR') return null;
  return rate === null ? null : m.amount * rate;
}

export function paymentReceivedUsd(
  p: Payment,
  rates: RateLookup,
): number | null {
  if (p.receivedUsd !== null) return p.receivedUsd;
  return toUsd(
    p.received,
    p.received.currency === 'USD' ? null : rates(p.date),
  );
}

export function mrrUsd(
  retainers: Retainer[],
  today: string,
  todayRate: number | null,
): number {
  return retainers
    .filter((r) => isRetainerRunning(r, today))
    .reduce((sum, r) => sum + (toUsd(r.perMonth, todayRate) ?? 0), 0);
}

const monthOf = (date: string) => date.slice(0, 7);

export function incomeForMonthUsd(
  payments: Payment[],
  month: string,
  rates: RateLookup,
): number {
  return payments
    .filter((p) => monthOf(p.date) === month)
    .reduce((sum, p) => sum + (paymentReceivedUsd(p, rates) ?? 0), 0);
}

// Month arithmetic on "YYYY-MM" strings, without Date objects.
function monthBefore(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const index = y * 12 + (m - 1) - n;
  const year = Math.floor(index / 12);
  return `${year}-${String((index % 12) + 1).padStart(2, '0')}`;
}

export function monthlySeries(
  payments: Payment[],
  endMonth: string,
  months: number,
  rates: RateLookup,
): { month: string; recurring: number; project: number }[] {
  const rows = Array.from({ length: months }, (_, i) => ({
    month: monthBefore(endMonth, months - 1 - i),
    recurring: 0,
    project: 0,
  }));
  const byMonth = new Map(rows.map((r) => [r.month, r]));
  for (const p of payments) {
    const row = byMonth.get(monthOf(p.date));
    const usd = paymentReceivedUsd(p, rates);
    if (!row || usd === null) continue;
    // Only a payment linked to a retainer alone is recurring; unlinked or double-linked is project.
    if (p.retainerId && !p.phaseId) row.recurring += usd;
    else row.project += usd;
  }
  return rows;
}

export function pipelineValueUsd(
  deals: Deal[],
  todayRate: number | null,
): number {
  return deals
    .filter((d) => OPEN_STAGES.includes(d.stage) && d.expectedValue)
    .reduce((sum, d) => sum + (toUsd(d.expectedValue!, todayRate) ?? 0), 0);
}

export function moneyProblems(
  payments: Payment[],
  rates: RateLookup,
): string[] {
  const lines: string[] = [];
  for (const p of payments) {
    if (!p.retainerId && !p.phaseId) {
      lines.push(
        `Payment on ${p.date} is not linked to a retainer or a phase.`,
      );
    } else if (p.retainerId && p.phaseId) {
      lines.push(
        `Payment on ${p.date} is linked to both a retainer and a phase. Pick one.`,
      );
    }
    if (paymentReceivedUsd(p, rates) === null) {
      lines.push(
        `Payment on ${p.date} in ${p.received.currency} has no exchange rate. ` +
          `It is left out of the totals. Set "received in USD" on it in Twenty.`,
      );
    }
  }
  return lines;
}
