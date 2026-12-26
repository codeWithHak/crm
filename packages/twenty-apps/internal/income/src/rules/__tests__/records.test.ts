import { describe, expect, it } from 'vitest';
import {
  listRecords,
  loadCrm,
  type ListRecords,
  type RecordClient,
} from '../records';

// Stands in for RestApiClient: answers each path from `pages`, in order.
const clientWith = (pages: unknown[]) => {
  const calls: { path: string; query: unknown }[] = [];
  const client = {
    get: async (path: string, options?: { query?: unknown }) => {
      calls.push({ path, query: options?.query });
      return pages[calls.length - 1];
    },
  } as unknown as RecordClient;
  return { client, calls };
};

describe('listRecords', () => {
  it('follows pages until the last one', async () => {
    const { client, calls } = clientWith([
      {
        data: { companies: [{ id: 'a' }] },
        pageInfo: { hasNextPage: true, endCursor: 'c1' },
      },
      {
        data: { companies: [{ id: 'b' }, { id: 'c' }] },
        pageInfo: { hasNextPage: false, endCursor: 'c3' },
      },
    ]);
    const rows = await listRecords('companies', client);
    expect(rows.map((r) => r.id)).toEqual(['a', 'b', 'c']);
    expect(calls).toEqual([
      {
        path: '/rest/companies',
        query: { limit: 200, depth: 0, starting_after: undefined },
      },
      {
        path: '/rest/companies',
        query: { limit: 200, depth: 0, starting_after: 'c1' },
      },
    ]);
  });
});

const page = (_plural: string, records: unknown[]) =>
  records as Record<string, unknown>[];

describe('loadCrm', () => {
  it('maps currency micros and trims dates', async () => {
    const fake = (async (plural: string) => {
      if (plural === 'payments') {
        return page('payments', [
          {
            id: 'pay1',
            companyId: 'c1',
            date: '2026-12-01T00:00:00.000Z',
            paid: { amountMicros: 1500000000, currencyCode: 'USD' },
            received: { amountMicros: 1350000000, currencyCode: 'USD' },
            receivedUsd: null,
            retainerId: null,
            phaseId: 'ph1',
          },
        ]);
      }
      if (plural === 'opportunities') {
        return page('opportunities', [
          {
            id: 'd1',
            companyId: 'c1',
            stage: 'TALKING',
            amount: { amountMicros: 2000000000, currencyCode: 'USD' },
          },
          {
            id: 'd2',
            companyId: null,
            stage: 'LEAD',
            amount: { amountMicros: null, currencyCode: '' },
          },
        ]);
      }
      if (plural === 'people') {
        return page('people', [
          {
            id: 'pe1',
            companyId: 'c1',
            name: { firstName: 'Ada', lastName: 'Ng' },
            emails: { primaryEmail: 'ada@example.test' },
            jobTitle: 'CTO',
          },
        ]);
      }
      return page(plural, []);
    }) as ListRecords;

    const data = await loadCrm(fake);
    expect(data.payments[0].paid).toEqual({ amount: 1500, currency: 'USD' });
    expect(data.payments[0].received.amount).toBe(1350);
    expect(data.payments[0].date).toBe('2026-12-01');
    expect(data.payments[0].phaseId).toBe('ph1');
    expect(data.deals[0]).toEqual({
      id: 'd1',
      companyId: 'c1',
      stage: 'TALKING',
      expectedValue: { amount: 2000, currency: 'USD' },
    });
    expect(data.deals[1].expectedValue).toBeNull();
    expect(data.people[0]).toEqual({
      id: 'pe1',
      companyId: 'c1',
      name: 'Ada Ng',
      email: 'ada@example.test',
      role: 'CTO',
    });
  });
});

describe('loadCrm data checks', () => {
  it('flags unknown currencies and missing fields instead of guessing', async () => {
    const fake = (async (plural: string) => {
      if (plural === 'companies')
        return page('companies', [{ id: 'c1', name: 'Acme' }]);
      if (plural === 'payments') {
        return page('payments', [
          {
            id: 'p1',
            companyId: 'c1',
            date: '2026-12-01',
            paid: { amountMicros: 1e9, currencyCode: 'EUR' },
            received: { amountMicros: 1e9, currencyCode: 'EUR' },
            receivedUsd: null,
            retainerId: null,
            phaseId: 'x',
          },
          {
            id: 'p2',
            companyId: 'c1',
            date: null,
            paid: { amountMicros: 1e9, currencyCode: 'USD' },
            received: { amountMicros: null, currencyCode: '' },
            receivedUsd: null,
            retainerId: null,
            phaseId: 'x',
          },
        ]);
      }
      if (plural === 'retainers') {
        return page('retainers', [
          {
            id: 'r1',
            companyId: 'c1',
            perMonth: { amountMicros: 5e8, currencyCode: 'USD' },
            startDate: null,
            endDate: null,
          },
        ]);
      }
      return page(plural, []);
    }) as ListRecords;

    const data = await loadCrm(fake);
    const issues = data.issues ?? [];
    expect(issues.some((l) => l.includes('EUR'))).toBe(true);
    expect(
      issues.some((l) => l.includes('Acme') && l.includes('no date')),
    ).toBe(true);
    expect(
      issues.some((l) => l.includes('Acme') && l.includes('received')),
    ).toBe(true);
    expect(
      issues.some((l) => l.includes('Acme') && l.includes('start date')),
    ).toBe(true);
  });
});

describe('loadCrm phase order', () => {
  it("reads the phase number from phaseNumber, not Twenty's hidden position field", async () => {
    const fake = (async (plural: string) => {
      if (plural === 'phases') {
        return page('phases', [
          {
            id: 'ph1',
            projectId: 'pr1',
            name: 'Build',
            amount: { amountMicros: 1000000000, currencyCode: 'USD' },
            invoiced: false,
            position: 0.5,
            phaseNumber: 2,
          },
        ]);
      }
      return page(plural, []);
    }) as ListRecords;

    const data = await loadCrm(fake);
    expect(data.phases[0].position).toBe(2);
  });
});

describe('loadCrm deal stages', () => {
  const withStages = (...stages: string[]) =>
    loadCrm((async (plural: string) => {
      const deals = stages.map((stage, i) => ({
        id: `d${i}`,
        companyId: 'c1',
        stage,
        amount: null,
      }));
      return page(plural, plural === 'opportunities' ? deals : []);
    }) as ListRecords);

  it('sums up deals in stages the dashboard does not know in one line', async () => {
    const data = await withStages('NEW', 'MEETING', 'NEW', 'LEAD');
    expect(data.issues).toHaveLength(1);
    expect(data.issues![0]).toMatch(/^3 deals .*MEETING, NEW/);
  });

  it('says nothing when every stage is known', async () => {
    expect(
      (await withStages('LEAD', 'TALKING', 'PROPOSAL_SENT', 'WON', 'LOST'))
        .issues,
    ).toEqual([]);
  });
});
