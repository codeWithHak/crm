import { describe, expect, it } from 'vitest';

import { axisUsd, moneyTicks, topClients } from '../chart';

describe('moneyTicks', () => {
  it.each([
    [2027, [0, 500, 1000, 1500, 2000, 2500]],
    [2500, [0, 500, 1000, 1500, 2000, 2500]],
    [7400, [0, 2000, 4000, 6000, 8000]],
    [90, [0, 20, 40, 60, 80, 100]],
    [120000, [0, 50000, 100000, 150000]],
  ])('covers %i with round steps', (max, ticks) => {
    expect(moneyTicks(max)).toEqual(ticks);
  });

  it('still draws a scale when there is no income', () => {
    expect(moneyTicks(0)).toEqual([0, 250, 500, 750, 1000]);
  });
});

describe('axisUsd', () => {
  it.each([
    [0, '$0'],
    [500, '$500'],
    [1500, '$1.5k'],
    [20000, '$20k'],
    [1250000, '$1.25m'],
  ])('writes %i as %s', (amount, text) => {
    expect(axisUsd(amount)).toBe(text);
  });
});

describe('topClients', () => {
  const rows = [5, 0, 9, 3, 1].map((paidTotalUsd, i) => ({
    id: `c${i}`,
    name: `Client ${i}`,
    paidTotalUsd,
  }));

  it('lists the clients who paid, highest first', () => {
    expect(topClients(rows, 5).map((c) => c.amount)).toEqual([9, 5, 3, 1]);
  });

  it('puts the rest in one row, so the list still adds up to the total', () => {
    expect(topClients(rows, 3)).toEqual([
      { id: 'c2', name: 'Client 2', amount: 9 },
      { id: 'c0', name: 'Client 0', amount: 5 },
      { id: null, name: '2 others', amount: 4 },
    ]);
  });
});
