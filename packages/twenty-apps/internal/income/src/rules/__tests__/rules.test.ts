import { describe, expect, it } from 'vitest';
import {
  clientStatus,
  currencyProblems,
  currentPhase,
  isPhasePaid,
  isRetainerRunning,
} from '../rules';
import type {
  CrmData,
  Deal,
  Payment,
  Phase,
  Project,
  Retainer,
} from '../types';

const TODAY = '2026-12-16';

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

function project(over: Partial<Project> = {}): Project {
  return {
    id: 'p1',
    companyId: 'c1',
    name: 'Website',
    totalPrice: { amount: 3000, currency: 'USD' },
    startDate: '2026-03-01',
    ...over,
  };
}

function phase(over: Partial<Phase> = {}): Phase {
  return {
    id: 'ph1',
    projectId: 'p1',
    name: 'Design',
    amount: { amount: 1000, currency: 'USD' },
    invoiced: true,
    position: 1,
    ...over,
  };
}

let paymentSeq = 0;
function payment(over: Partial<Payment> = {}): Payment {
  paymentSeq += 1;
  return {
    id: `pay${paymentSeq}`,
    companyId: 'c1',
    date: '2026-05-01',
    paid: { amount: 1000, currency: 'USD' },
    received: { amount: 900, currency: 'USD' },
    receivedUsd: null,
    retainerId: null,
    phaseId: null,
    ...over,
  };
}

function deal(over: Partial<Deal> = {}): Deal {
  return {
    id: 'd1',
    companyId: 'c1',
    stage: 'LEAD',
    expectedValue: null,
    ...over,
  };
}

function data(over: Partial<CrmData> = {}): CrmData {
  return {
    companies: [{ id: 'c1', name: 'Northwind Labs', source: 'UPWORK' }],
    people: [],
    deals: [],
    retainers: [],
    projects: [],
    phases: [],
    payments: [],
    ...over,
  };
}

describe('isRetainerRunning', () => {
  it('is running with no end date', () => {
    expect(isRetainerRunning(retainer(), TODAY)).toBe(true);
  });
  it('is still running on its end date', () => {
    expect(isRetainerRunning(retainer({ endDate: '2026-12-16' }), TODAY)).toBe(
      true,
    );
  });
  it('has stopped the day after its end date', () => {
    expect(isRetainerRunning(retainer({ endDate: '2026-12-15' }), TODAY)).toBe(
      false,
    );
  });
  it('has not started when the start date is in the future', () => {
    expect(
      isRetainerRunning(retainer({ startDate: '2026-12-17' }), TODAY),
    ).toBe(false);
  });
});

describe('isPhasePaid', () => {
  it('is paid when payments add up to the phase amount', () => {
    const pays = [
      payment({ phaseId: 'ph1', paid: { amount: 600, currency: 'USD' } }),
      payment({ phaseId: 'ph1', paid: { amount: 400, currency: 'USD' } }),
    ];
    expect(isPhasePaid(phase(), pays)).toBe(true);
  });
  it('is not paid when payments fall short', () => {
    const pays = [
      payment({ phaseId: 'ph1', paid: { amount: 600, currency: 'USD' } }),
    ];
    expect(isPhasePaid(phase(), pays)).toBe(false);
  });
  it('ignores a payment in another currency and reports it', () => {
    const pays = [
      payment({ phaseId: 'ph1', paid: { amount: 1000, currency: 'PKR' } }),
    ];
    expect(isPhasePaid(phase(), pays)).toBe(false);
    const problems = currencyProblems(
      data({ projects: [project()], phases: [phase()], payments: pays }),
    );
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('Design');
  });
});

describe('clientStatus', () => {
  it('is active with a running retainer', () => {
    expect(clientStatus('c1', data({ retainers: [retainer()] }), TODAY)).toBe(
      'active',
    );
  });
  it('is active with an unpaid phase', () => {
    expect(
      clientStatus(
        'c1',
        data({ projects: [project()], phases: [phase()] }),
        TODAY,
      ),
    ).toBe('active');
  });
  it('is pipeline with an open deal and no payments', () => {
    expect(
      clientStatus('c1', data({ deals: [deal({ stage: 'TALKING' })] }), TODAY),
    ).toBe('pipeline');
  });
  it('is pipeline when all work is paid and a new lead is open', () => {
    const d = data({
      projects: [project()],
      phases: [phase()],
      payments: [payment({ phaseId: 'ph1' })],
      deals: [deal({ stage: 'LEAD' })],
    });
    expect(clientStatus('c1', d, TODAY)).toBe('pipeline');
  });
  it('is past when all work is paid and the retainer ended', () => {
    const d = data({
      retainers: [retainer({ endDate: '2026-06-30' })],
      projects: [project()],
      phases: [phase()],
      payments: [payment({ phaseId: 'ph1' })],
    });
    expect(clientStatus('c1', d, TODAY)).toBe('past');
  });
  it('is not counted with only a lost deal', () => {
    expect(
      clientStatus('c1', data({ deals: [deal({ stage: 'LOST' })] }), TODAY),
    ).toBeNull();
  });
  it('is not counted with only a won deal', () => {
    expect(
      clientStatus('c1', data({ deals: [deal({ stage: 'WON' })] }), TODAY),
    ).toBeNull();
  });
});

describe('currentPhase', () => {
  const older = project({ id: 'p1', startDate: '2026-03-01' });
  const newer = project({ id: 'p2', name: 'App', startDate: '2026-09-01' });
  const p2a = phase({ id: 'p2a', projectId: 'p2', name: 'Build', position: 1 });
  const p2b = phase({
    id: 'p2b',
    projectId: 'p2',
    name: 'Launch',
    position: 2,
  });
  const p1a = phase({ id: 'p1a', projectId: 'p1', name: 'Old', position: 1 });

  it('returns the first unpaid phase of the newest project', () => {
    const d = data({
      projects: [older, newer],
      phases: [p2b, p2a, p1a],
      payments: [payment({ phaseId: 'p2a' }), payment({ phaseId: 'p1a' })],
    });
    const cur = currentPhase('c1', d);
    expect(cur?.project.id).toBe('p2');
    expect(cur?.phase.id).toBe('p2b');
  });
  it('returns null when every phase is paid', () => {
    const d = data({
      projects: [older, newer],
      phases: [p2b, p2a, p1a],
      payments: [
        payment({ phaseId: 'p2a' }),
        payment({ phaseId: 'p2b' }),
        payment({ phaseId: 'p1a' }),
      ],
    });
    expect(currentPhase('c1', d)).toBeNull();
  });
});
