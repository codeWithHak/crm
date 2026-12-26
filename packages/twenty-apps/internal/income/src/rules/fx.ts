// PKR -> USD rates from the free @fawazahmed0/currency-api, with its mirror as fallback.

export type RateLookup = (date: string) => number | null;

const MAX_DAYS_BACK = 7;

function urlsFor(date: string): string[] {
  return [
    `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/v1/currencies/pkr.json`,
    `https://${date}.currency-api.pages.dev/v1/currencies/pkr.json`,
  ];
}

const DEFAULT_TIMEOUT_MS = 3000;

// One day's rate: a number, 'missing' (a source answered but has no rate),
// or 'down' (no source answered in time).
async function tryDate(
  date: string,
  fetchFn: typeof fetch,
  timeoutMs: number,
): Promise<number | 'missing' | 'down'> {
  let answered = false;
  for (const url of urlsFor(date)) {
    try {
      const res = await fetchFn(url, {
        signal: AbortSignal.timeout(timeoutMs),
      });
      answered = true;
      if (!res.ok) continue;
      const body = (await res.json()) as { pkr?: { usd?: unknown } };
      const rate = body.pkr?.usd;
      if (typeof rate === 'number' && rate > 0) return rate;
    } catch {
      // timed out or refused: try the next source
    }
  }
  return answered ? 'missing' : 'down';
}

export async function fetchPkrToUsd(
  date: string | 'latest',
  fetchFn: typeof fetch = fetch,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<number | null> {
  const r = await tryDate(date, fetchFn, timeoutMs);
  return typeof r === 'number' ? r : null;
}

// Day arithmetic on a YYYY-MM-DD string, done in UTC so the server time zone cannot shift it.
export function dayBefore(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - days)).toISOString().slice(0, 10);
}

// Step back day by day only while the sources answer "no rate"; stop at once if they are down.
async function rateOnOrBefore(
  date: string,
  fetchFn: typeof fetch,
  timeoutMs: number,
): Promise<number | null> {
  for (let back = 0; back <= MAX_DAYS_BACK; back++) {
    const r = await tryDate(dayBefore(date, back), fetchFn, timeoutMs);
    if (typeof r === 'number') return r;
    if (r === 'down') return null;
  }
  return null;
}

export async function loadRates(
  dates: string[],
  fetchFn: typeof fetch = fetch,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<{ lookup: RateLookup; today: number | null }> {
  const unique = [...new Set(dates)];
  const [today, ...found] = await Promise.all([
    fetchPkrToUsd('latest', fetchFn, timeoutMs),
    ...unique.map((d) => rateOnOrBefore(d, fetchFn, timeoutMs)),
  ]);
  const byDate = new Map(unique.map((d, i) => [d, found[i]]));
  return { lookup: (date) => byDate.get(date) ?? null, today };
}
