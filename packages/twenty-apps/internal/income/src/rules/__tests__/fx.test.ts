import { describe, expect, it } from 'vitest';
import { fetchPkrToUsd, loadRates } from '../fx';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

describe('fetchPkrToUsd', () => {
  it('reads the rate from the first source', async () => {
    const urls: string[] = [];
    const fake = (async (url: string) => {
      urls.push(url);
      return json({ pkr: { usd: 0.0036 } });
    }) as unknown as typeof fetch;
    expect(await fetchPkrToUsd('2026-12-16', fake)).toBe(0.0036);
    expect(urls[0]).toBe(
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@2026-12-16/v1/currencies/pkr.json',
    );
  });

  it('falls back to the second source when the first fails', async () => {
    const fake = (async (url: string) =>
      url.includes('jsdelivr')
        ? json({}, 404)
        : json({ pkr: { usd: 0.0035 } })) as unknown as typeof fetch;
    expect(await fetchPkrToUsd('2026-12-16', fake)).toBe(0.0035);
  });

  it('returns null when both sources fail', async () => {
    const fake = (async () => {
      throw new Error('network down');
    }) as unknown as typeof fetch;
    expect(await fetchPkrToUsd('2026-12-16', fake)).toBeNull();
  });
});

describe('loadRates', () => {
  it('uses the nearest earlier day within 7 days', async () => {
    const fake = (async (url: string) =>
      url.includes('2026-12-13')
        ? json({ pkr: { usd: 0.0034 } })
        : json({}, 404)) as unknown as typeof fetch;
    const { lookup } = await loadRates(['2026-12-16'], fake);
    expect(lookup('2026-12-16')).toBe(0.0034);
  });

  it('gives null when no rate exists within 7 days', async () => {
    const fake = (async (url: string) =>
      url.includes('2026-12-01')
        ? json({ pkr: { usd: 0.0034 } })
        : json({}, 404)) as unknown as typeof fetch;
    const { lookup } = await loadRates(['2026-12-16'], fake);
    expect(lookup('2026-12-16')).toBeNull();
  });

  it('crosses a month edge when stepping back', async () => {
    const fake = (async (url: string) =>
      url.includes('2026-11-29')
        ? json({ pkr: { usd: 0.0033 } })
        : json({}, 404)) as unknown as typeof fetch;
    const { lookup } = await loadRates(['2026-12-02'], fake);
    expect(lookup('2026-12-02')).toBe(0.0033);
  });

  it('loads today from the latest rate', async () => {
    const fake = (async (url: string) =>
      url.includes('@latest') || url.startsWith('https://latest.')
        ? json({ pkr: { usd: 0.0037 } })
        : json({}, 404)) as unknown as typeof fetch;
    const { today } = await loadRates([], fake);
    expect(today).toBe(0.0037);
  });
});

describe('a rate source that hangs', () => {
  // Never answers, but gives up when the request is aborted.
  const hanging = ((_url: string, init?: RequestInit) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () =>
        reject(new Error('aborted')),
      );
    })) as unknown as typeof fetch;

  it('gives up after the timeout', async () => {
    expect(await fetchPkrToUsd('2026-12-16', hanging, 20)).toBeNull();
  });

  it('does not step back through earlier days when the sources are down', async () => {
    let calls = 0;
    const counting = ((url: string, init?: RequestInit) => {
      calls += 1;
      return hanging(url, init);
    }) as unknown as typeof fetch;
    const started = Date.now();
    const { lookup, today } = await loadRates(['2026-12-16'], counting, 20);
    expect(lookup('2026-12-16')).toBeNull();
    expect(today).toBeNull();
    expect(calls).toBe(4); // latest x2 hosts, the date x2 hosts
    expect(Date.now() - started).toBeLessThan(1000);
  });
});
