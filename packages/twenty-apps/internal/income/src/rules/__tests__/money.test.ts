import { describe, expect, it } from 'vitest';
import {
  incomeForMonthUsd,
  moneyProblems,
  monthlySeries,
  mrrUsd,
  paymentReceivedUsd,
  pipelineValueUsd,
  toUsd,
} from '../money';
import type { RateLookup } from '../fx';
import type { Deal, Payment, Retainer } from '../types';

const RATE = 0.0036;
const rates: RateLookup = () => RATE;
const noRates: RateLookup = () => null;

let seq = 0;
function payment(over: Partial<Payment> = {}): Payment {
  seq += 1;
  return {
    id: `pay${seq}`,
    companyId: 'c1',
    date: '2026-12-05',
    paid: { amount: 100, currency: 'USD' },
    received: { amount: 100, currency: 'USD' },
    receivedUsd: null,
    retainerId: null,
    phaseId: 'ph1',
    ...over,
  };
}

function retainer(over: Partial<Retainer> = {}): Retainer {
  return {
    id: 'r1',
    companyId: 'c1',
    perMonth: { amount: 500, currency: 'USD' },
    startDate: '2026-01-01',
    endDate: null,
    ...over,
  };
}

describe('toUsd', () => {
  it('passes USD through and converts PKR', () => {
    expect(toUsd({ amount: 10, currency: 'USD' }, null)).toBe(10);
    expect(toUsd({ amount: 1000, currency: 'PKR' }, 0.004)).toBe(4);
    expect(toUsd({ amount: 1000, currency: 'PKR' }, null)).toBeNull();
  });
});

describe('paymentReceivedUsd', () => {
  const pkr = payment({
    paid: { amount: 280_000, currency: 'PKR' },
    received: { amount: 280_000, currency: 'PKR' },
  });
  it('converts a PKR payment at the rate of its date', () => {
    expect(paymentReceivedUsd(pkr, rates)).toBeCloseTo(1008, 6);
  });
  it('uses the fixed receivedUsd when set', () => {
    expect(paymentReceivedUsd({ ...pkr, receivedUsd: 1000 }, rates)).toBe(1000);
  });
  it('gives null with no rate and no receivedUsd', () => {
    expect(paymentReceivedUsd(pkr, noRates)).toBeNull();
  });
});

describe('mrrUsd', () => {
  it('adds running retainers only, converting PKR at today rate', () => {
    const rs = [
      retainer({ id: 'a' }),
      retainer({ id: 'b', perMonth: { amount: 100_000, currency: 'PKR' } }),
      retainer({
        id: 'c',
        perMonth: { amount: 900, currency: 'USD' },
        endDate: '2026-06-30',
      }),
    ];
    expect(mrrUsd(rs, '2026-12-16', RATE)).toBeCloseTo(860, 6);
  });
});

describe('incomeForMonthUsd', () => {
  it('counts payments by the month in their date string', () => {
    const ps = [
      payment({
        date: '2026-11-30',
        received: { amount: 100, currency: 'USD' },
      }),
      payment({
        date: '2026-12-01',
        received: { amount: 200, currency: 'USD' },
      }),
    ];
    expect(incomeForMonthUsd(ps, '2026-12', rates)).toBe(200);
  });
  it('counts a payment linked to nothing', () => {
    const ps = [
      payment({ phaseId: null, received: { amount: 50, currency: 'USD' } }),
    ];
    expect(incomeForMonthUsd(ps, '2026-12', rates)).toBe(50);
  });
  it('leaves out a payment with no rate', () => {
    const ps = [
      payment({ received: { amount: 50, currency: 'USD' } }),
      payment({ received: { amount: 1000, currency: 'PKR' } }),
    ];
    expect(incomeForMonthUsd(ps, '2026-12', noRates)).toBe(50);
  });
});

describe('monthlySeries', () => {
  it('returns 12 months oldest first, split recurring and project', () => {
    const ps = [
      payment({
        date: '2026-12-03',
        retainerId: 'r1',
        phaseId: null,
        received: { amount: 500, currency: 'USD' },
      }),
      payment({
        date: '2026-12-04',
        received: { amount: 300, currency: 'USD' },
      }),
      payment({
        date: '2026-12-05',
        phaseId: null,
        received: { amount: 20, currency: 'USD' },
      }),
      payment({
        date: '2025-12-31',
        received: { amount: 999, currency: 'USD' },
      }),
    ];
    const rows = monthlySeries(ps, '2026-12', 12, rates);
    expect(rows).toHaveLength(12);
    expect(rows[0].month).toBe('2026-01');
    expect(rows[11]).toEqual({
      month: '2026-12',
      recurring: 500,
      project: 320,
    });
    expect(rows.reduce((s, r) => s + r.recurring + r.project, 0)).toBe(820);
  });
  it('puts a payment linked to both retainer and phase in project', () => {
    const ps = [
      payment({
        date: '2026-12-03',
        retainerId: 'r1',
        phaseId: 'ph1',
        received: { amount: 70, currency: 'USD' },
      }),
    ];
    const rows = monthlySeries(ps, '2026-12', 12, rates);
    expect(rows[11]).toEqual({ month: '2026-12', recurring: 0, project: 70 });
  });
  it('crosses a year edge', () => {
    const rows = monthlySeries([], '2026-02', 3, rates);
    expect(rows.map((r) => r.month)).toEqual(['2025-12', '2026-01', '2026-02']);
  });
});

describe('pipelineValueUsd', () => {
  it('adds open deals only', () => {
    const d = (stage: Deal['stage'], amount: number): Deal => ({
      id: stage,
      companyId: 'c1',
      stage,
      expectedValue: { amount, currency: 'USD' },
    });
    const deals = [
      d('LEAD', 1000),
      d('PROPOSAL_SENT', 2000),
      d('WON', 5000),
      d('LOST', 7000),
    ];
    expect(pipelineValueUsd(deals, RATE)).toBe(3000);
  });
});

describe('moneyProblems', () => {
  it('lists unlinked, double-linked and unconvertible payments', () => {
    const ps = [
      payment({ date: '2026-12-01', phaseId: null }),
      payment({ date: '2026-12-02', retainerId: 'r1', phaseId: 'ph1' }),
      payment({
        date: '2026-12-03',
        received: { amount: 1000, currency: 'PKR' },
      }),
      payment({ date: '2026-12-04' }),
    ];
    const lines = moneyProblems(ps, (d) => (d === '2026-12-03' ? null : RATE));
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain('2026-12-01');
    expect(lines[1]).toContain('2026-12-02');
    expect(lines[2]).toContain('2026-12-03');
  });
});
