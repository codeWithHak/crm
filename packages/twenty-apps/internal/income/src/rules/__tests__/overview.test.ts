import { describe, expect, it } from 'vitest';
import { fixture } from './fixture';
import { buildOverview, rateDates, todayIn } from '../overview';
import type { CrmData } from '../types';

const RATE = 0.0036;
const rates = () => RATE;
const TODAY = '2026-12-16';

describe('buildOverview with the fixture', () => {
  const o = buildOverview(fixture, TODAY, rates, RATE);

  it('lists clients active, then pipeline, then past, by name', () => {
    expect(o.clients.map((c) => [c.name, c.status])).toEqual([
      ['Bluefin Health', 'active'],
      ['Karachi Bakers', 'active'],
      ['Northwind Labs', 'active'],
      ['Quartz Analytics', 'pipeline'],
      ['Tidewater Freight', 'pipeline'],
      ['Old Mill Studio', 'past'],
    ]);
  });

  it('describes type, per month, paid total and current phase', () => {
    const by = Object.fromEntries(o.clients.map((c) => [c.name, c]));
    expect(by['Northwind Labs'].type).toBe('retainer');
    expect(by['Northwind Labs'].perMonthUsd).toBe(1200);
    expect(by['Northwind Labs'].paidTotalUsd).toBe(1080 * 12);
    expect(by['Bluefin Health'].type).toBe('project');
    expect(by['Bluefin Health'].current).toBe('Phase 3 of 3');
    expect(by['Old Mill Studio'].type).toBe('both');
    expect(by['Old Mill Studio'].current).toBe('done');
    expect(by['Old Mill Studio'].perMonthUsd).toBe(0);
    expect(by['Tidewater Freight'].type).toBe('-');
    expect(by['Tidewater Freight'].current).toBe('Talking');
    expect(by['Quartz Analytics'].current).toBe('Proposal sent');
  });

  it('computes the four numbers', () => {
    expect(o.mrr).toBeCloseTo(1200 + 150000 * RATE, 6);
    expect(o.incomeThisMonth).toBeCloseTo(1080 + 150000 * RATE + 2500, 6);
    expect(o.activeCount).toBe(3);
    expect(o.pastCount).toBe(1);
    expect(o.pipelineValue).toBe(4000 + 6500);
    expect(o.series).toHaveLength(12);
    expect(o.series[11].month).toBe('2026-12');
  });

  it('gives the facts shown under the four numbers', () => {
    expect(o.incomeLastMonth).toBe(
      o.series[10].recurring + o.series[10].project,
    );
    expect(o.incomeLastMonth).toBeGreaterThan(0);
    expect(o.runningRetainers).toBe(2);
    expect(o.openDeals).toBe(2);
  });

  it('has no data problems', () => {
    expect(o.problems).toEqual([]);
  });
});

describe('buildOverview with an empty CRM', () => {
  it('gives zeros and no clients', () => {
    const empty: CrmData = {
      companies: [],
      people: [],
      deals: [],
      retainers: [],
      projects: [],
      phases: [],
      payments: [],
    };
    const o = buildOverview(empty, TODAY, rates, null);
    expect(o.mrr).toBe(0);
    expect(o.incomeThisMonth).toBe(0);
    expect(o.clients).toEqual([]);
    expect(o.series).toHaveLength(12);
  });
});

describe('rateDates', () => {
  it('lists only dates of non-USD payments without a fixed USD value', () => {
    const dates = rateDates(fixture);
    expect(dates.length).toBeGreaterThan(0);
    expect(dates.every((d) => /^\d{4}-\d{2}-05$/.test(d))).toBe(true);
  });
});

describe('todayIn', () => {
  it('uses the Karachi date, not the server date', () => {
    // 2026-12-15 20:30 UTC is already 2026-12-16 01:30 in Karachi (UTC+5).
    expect(todayIn('Asia/Karachi', new Date('2026-12-15T20:30:00Z'))).toBe(
      '2026-12-16',
    );
  });
});

describe('buildOverview data problems', () => {
  it('includes problems found while loading', () => {
    const o = buildOverview(
      { ...fixture, issues: ['Retainer of Acme has no start date.'] },
      TODAY,
      rates,
      RATE,
    );
    expect(o.problems).toContain('Retainer of Acme has no start date.');
  });
});
