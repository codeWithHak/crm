import { type RestApiClient } from 'twenty-client-sdk/rest';

import type {
  Company,
  CrmData,
  Currency,
  Deal,
  DealStage,
  Money,
  Payment,
  Person,
  Phase,
  Project,
  Retainer,
  Source,
} from './types';

type Row = Record<string, unknown>;

export type RecordClient = Pick<RestApiClient, 'get'>;
export type ListRecords = (plural: string) => Promise<Row[]>;

type RecordPage = {
  data?: Record<string, Row[]>;
  pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
};

export async function listRecords(
  plural: string,
  client: RecordClient,
): Promise<Row[]> {
  const rows: Row[] = [];
  let cursor: string | undefined;
  do {
    const page: RecordPage = await client.get<RecordPage>(`/rest/${plural}`, {
      query: { limit: 200, depth: 0, starting_after: cursor },
    });
    rows.push(...(page.data?.[plural] ?? []));
    cursor = page.pageInfo?.hasNextPage
      ? (page.pageInfo.endCursor ?? undefined)
      : undefined;
  } while (cursor);
  return rows;
}

const str = (v: unknown): string | null =>
  typeof v === 'string' && v !== '' ? v : null;
const day = (v: unknown): string | null => str(v)?.slice(0, 10) ?? null;

const CURRENCIES: Currency[] = ['USD', 'PKR'];
const ZERO_USD: Money = { amount: 0, currency: 'USD' };

// Collects plain-English data problems while mapping records.
type Note = (line: string) => void;

// A Twenty CURRENCY value, or null when it is empty. `owner` names the field for problem lines.
function money(v: unknown, note?: Note, owner?: string): Money | null {
  const c = v as { amountMicros?: unknown; currencyCode?: unknown } | null;
  if (!c || c.amountMicros === null || c.amountMicros === undefined)
    return null;
  const micros = Number(c.amountMicros);
  const code = str(c.currencyCode);
  if (!Number.isFinite(micros) || !code) return null;
  if (!CURRENCIES.includes(code as Currency)) {
    note?.(
      `${owner ?? 'An amount'} is in ${code}. Only USD and PKR are supported, so it counts as $0.`,
    );
    return null;
  }
  return { amount: micros / 1_000_000, currency: code as Currency };
}

// A required CURRENCY field: flags it when empty, and falls back to $0.
function requiredMoney(
  v: unknown,
  note: Note,
  owner: string,
  field: string,
): Money {
  const c = v as { amountMicros?: unknown; currencyCode?: unknown } | null;
  const code = str(c?.currencyCode);
  const m = money(v, note, `${owner} ${field}`);
  if (m) return m;
  if (!code || CURRENCIES.includes(code as Currency))
    note(`${owner} has no ${field} amount. It counts as $0.`);
  return ZERO_USD;
}

function toCompany(r: Row): Company {
  return {
    id: String(r.id),
    name: str(r.name) ?? '(no name)',
    source: (str(r.source) as Source) ?? null,
  };
}

function toPerson(r: Row): Person {
  const n = (r.name ?? {}) as { firstName?: string; lastName?: string };
  const e = (r.emails ?? {}) as { primaryEmail?: string };
  return {
    id: String(r.id),
    companyId: str(r.companyId),
    name: [n.firstName, n.lastName].filter(Boolean).join(' ') || '(no name)',
    email: str(e.primaryEmail),
    role: str(r.jobTitle),
  };
}

function toDeal(r: Row, note: Note, owner: string): Deal {
  return {
    id: String(r.id),
    companyId: str(r.companyId),
    stage: (str(r.stage) ?? 'LEAD') as DealStage,
    expectedValue: money(r.amount, note, `Deal for ${owner}`),
  };
}

function toRetainer(r: Row, note: Note, owner: string): Retainer {
  const startDate = day(r.startDate);
  if (!startDate)
    note(`Retainer of ${owner} has no start date. It is left out of MRR.`);
  return {
    id: String(r.id),
    companyId: str(r.companyId) ?? '',
    perMonth: requiredMoney(
      r.perMonth,
      note,
      `Retainer of ${owner}`,
      'per month',
    ),
    startDate: startDate ?? '9999-12-31',
    endDate: day(r.endDate),
  };
}

function toProject(r: Row, note: Note, owner: string): Project {
  return {
    id: String(r.id),
    companyId: str(r.companyId) ?? '',
    name: str(r.name) ?? '(no name)',
    totalPrice: money(r.totalPrice, note, `Project of ${owner}`) ?? ZERO_USD,
    startDate: day(r.startDate) ?? '0000-01-01',
  };
}

function toPhase(r: Row, note: Note): Phase {
  const name = str(r.name) ?? '(no name)';
  return {
    id: String(r.id),
    projectId: str(r.projectId) ?? '',
    name,
    amount: requiredMoney(r.amount, note, `Phase "${name}"`, 'phase'),
    invoiced: r.invoiced === true,
    position: typeof r.phaseNumber === 'number' ? r.phaseNumber : 0,
  };
}

function toPayment(r: Row, note: Note, owner: string): Payment {
  const date = day(r.date);
  const label = `Payment from ${owner}${date ? ` on ${date}` : ''}`;
  if (!date)
    note(`${label} has no date. It is left out of the monthly numbers.`);
  const usd =
    r.receivedUsd === null || r.receivedUsd === undefined
      ? null
      : Number(r.receivedUsd);
  return {
    id: String(r.id),
    companyId: str(r.companyId) ?? '',
    date: date ?? '0000-01-01',
    paid: requiredMoney(r.paid, note, label, 'paid'),
    received: requiredMoney(r.received, note, label, 'received'),
    receivedUsd: usd !== null && Number.isFinite(usd) ? usd : null,
    retainerId: str(r.retainerId),
    phaseId: str(r.phaseId),
  };
}

const STAGES: DealStage[] = ['LEAD', 'TALKING', 'PROPOSAL_SENT', 'WON', 'LOST'];

// One line for all deals in stages this page does not know: they count nowhere.
function stageProblem(deals: Deal[]): string[] {
  const unknown = deals.filter((d) => !STAGES.includes(d.stage));
  if (unknown.length === 0) return [];
  const names = [...new Set(unknown.map((d) => d.stage))].sort().join(', ');
  const [count, are] =
    unknown.length === 1
      ? ['1 deal', 'is']
      : [`${unknown.length} deals`, 'are'];
  return [
    `${count} in Twenty ${are} in a stage this page does not know (${names}). Set one of Lead, Talking, Proposal sent, Won or Lost.`,
  ];
}

export async function loadCrm(list: ListRecords): Promise<CrmData> {
  const [companies, people, deals, retainers, projects, phases, payments] =
    await Promise.all(
      [
        'companies',
        'people',
        'opportunities',
        'retainers',
        'projects',
        'phases',
        'payments',
      ].map(list),
    );
  const issues: string[] = [];
  const note: Note = (line) => issues.push(line);
  const mappedCompanies = companies.map(toCompany);
  const names = new Map(mappedCompanies.map((c) => [c.id, c.name]));
  const owner = (r: Row) =>
    names.get(str(r.companyId) ?? '') ?? 'an unknown company';
  const mappedDeals = deals.map((r) => toDeal(r, note, owner(r)));
  issues.push(...stageProblem(mappedDeals));
  return {
    companies: mappedCompanies,
    people: people.map(toPerson),
    deals: mappedDeals,
    retainers: retainers.map((r) => toRetainer(r, note, owner(r))),
    projects: projects.map((r) => toProject(r, note, owner(r))),
    phases: phases.map((r) => toPhase(r, note)),
    payments: payments.map((r) => toPayment(r, note, owner(r))),
    issues,
  };
}
