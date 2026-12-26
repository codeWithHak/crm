import type { RateLookup } from './fx';
import {
  incomeForMonthUsd,
  moneyProblems,
  monthlySeries,
  mrrUsd,
  paymentReceivedUsd,
  pipelineValueUsd,
} from './money';
import {
  clientStatus,
  currencyProblems,
  currentPhase,
  isRetainerRunning,
  OPEN_STAGES,
} from './rules';
import type { ClientStatus, CrmData, DealStage } from './types';

export const STAGE_LABEL: Record<DealStage, string> = {
  LEAD: 'Lead',
  TALKING: 'Talking',
  PROPOSAL_SENT: 'Proposal sent',
  WON: 'Won',
  LOST: 'Lost',
};

export type ClientRow = {
  id: string;
  name: string;
  status: ClientStatus;
  type: 'retainer' | 'project' | 'both' | '-';
  perMonthUsd: number;
  paidTotalUsd: number;
  current: string;
};

export type Overview = {
  mrr: number;
  runningRetainers: number;
  incomeThisMonth: number;
  incomeLastMonth: number;
  activeCount: number;
  pastCount: number;
  pipelineValue: number;
  openDeals: number;
  series: { month: string; recurring: number; project: number }[];
  clients: ClientRow[];
  problems: string[];
};

// Today's date as YYYY-MM-DD in a given time zone.
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

// Payment dates that need a PKR rate: non-USD money with no fixed USD value.
export function rateDates(data: CrmData): string[] {
  const dates = data.payments
    .filter((p) => p.received.currency !== 'USD' && p.receivedUsd === null)
    .map((p) => p.date);
  return [...new Set(dates)];
}

const STATUS_ORDER: Record<ClientStatus, number> = {
  active: 0,
  pipeline: 1,
  past: 2,
};

export function currentText(
  companyId: string,
  data: CrmData,
  status: ClientStatus,
): string {
  if (status === 'pipeline') {
    const open = data.deals
      .filter((d) => d.companyId === companyId && OPEN_STAGES.includes(d.stage))
      .sort(
        (a, b) => OPEN_STAGES.indexOf(b.stage) - OPEN_STAGES.indexOf(a.stage),
      );
    if (open.length) return STAGE_LABEL[open[0].stage];
  }
  const cur = currentPhase(companyId, data);
  if (cur) {
    const phases = data.phases
      .filter((ph) => ph.projectId === cur.project.id)
      .sort((a, b) => a.position - b.position);
    return `Phase ${phases.indexOf(cur.phase) + 1} of ${phases.length}`;
  }
  return data.projects.some((p) => p.companyId === companyId) ? 'done' : '-';
}

export function buildOverview(
  data: CrmData,
  today: string,
  rates: RateLookup,
  todayRate: number | null,
): Overview {
  const clients: ClientRow[] = [];
  for (const c of data.companies) {
    const status = clientStatus(c.id, data, today);
    if (!status) continue;
    const retainers = data.retainers.filter((r) => r.companyId === c.id);
    const hasProject = data.projects.some((p) => p.companyId === c.id);
    const type =
      retainers.length && hasProject
        ? 'both'
        : retainers.length
          ? 'retainer'
          : hasProject
            ? 'project'
            : '-';
    clients.push({
      id: c.id,
      name: c.name,
      status,
      type,
      perMonthUsd: mrrUsd(retainers, today, todayRate),
      paidTotalUsd: data.payments
        .filter((p) => p.companyId === c.id)
        .reduce((s, p) => s + (paymentReceivedUsd(p, rates) ?? 0), 0),
      current: currentText(c.id, data, status),
    });
  }
  clients.sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      a.name.localeCompare(b.name),
  );

  const month = today.slice(0, 7);
  const series = monthlySeries(data.payments, month, 12, rates);
  const lastMonth = series[series.length - 2];
  return {
    mrr: mrrUsd(data.retainers, today, todayRate),
    runningRetainers: data.retainers.filter((r) => isRetainerRunning(r, today))
      .length,
    incomeThisMonth: incomeForMonthUsd(data.payments, month, rates),
    incomeLastMonth: lastMonth.recurring + lastMonth.project,
    activeCount: clients.filter((c) => c.status === 'active').length,
    pastCount: clients.filter((c) => c.status === 'past').length,
    pipelineValue: pipelineValueUsd(data.deals, todayRate),
    openDeals: data.deals.filter((d) => OPEN_STAGES.includes(d.stage)).length,
    series,
    clients,
    problems: [
      ...(data.issues ?? []),
      ...currencyProblems(data),
      ...moneyProblems(data.payments, rates),
    ],
  };
}
