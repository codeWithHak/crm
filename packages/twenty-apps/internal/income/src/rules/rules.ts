import type {
  ClientStatus,
  CrmData,
  DealStage,
  Phase,
  Payment,
  Project,
  Retainer,
} from './types';

// Dates are YYYY-MM-DD strings, so plain string comparison orders them correctly.

export const OPEN_STAGES: DealStage[] = ['LEAD', 'TALKING', 'PROPOSAL_SENT'];

export function isRetainerRunning(r: Retainer, today: string): boolean {
  if (r.startDate > today) return false;
  return r.endDate === null || r.endDate >= today;
}

export function phasePaidAmount(phase: Phase, payments: Payment[]): number {
  return payments
    .filter(
      (p) =>
        p.phaseId === phase.id && p.paid.currency === phase.amount.currency,
    )
    .reduce((sum, p) => sum + p.paid.amount, 0);
}

export function isPhasePaid(phase: Phase, payments: Payment[]): boolean {
  return phasePaidAmount(phase, payments) >= phase.amount.amount;
}

function projectsOf(companyId: string, data: CrmData): Project[] {
  return data.projects.filter((p) => p.companyId === companyId);
}

function phasesOf(projectId: string, data: CrmData): Phase[] {
  return data.phases
    .filter((ph) => ph.projectId === projectId)
    .sort((a, b) => a.position - b.position);
}

export function clientStatus(
  companyId: string,
  data: CrmData,
  today: string,
): ClientStatus | null {
  const hasRunningRetainer = data.retainers.some(
    (r) => r.companyId === companyId && isRetainerRunning(r, today),
  );
  const hasUnpaidPhase = projectsOf(companyId, data).some((pr) =>
    phasesOf(pr.id, data).some((ph) => !isPhasePaid(ph, data.payments)),
  );
  if (hasRunningRetainer || hasUnpaidPhase) return 'active';

  const hasOpenDeal = data.deals.some(
    (d) => d.companyId === companyId && OPEN_STAGES.includes(d.stage),
  );
  if (hasOpenDeal) return 'pipeline';

  if (data.payments.some((p) => p.companyId === companyId)) return 'past';
  return null;
}

export function currentPhase(
  companyId: string,
  data: CrmData,
): { project: Project; phase: Phase } | null {
  const newestFirst = [...projectsOf(companyId, data)].sort((a, b) =>
    b.startDate.localeCompare(a.startDate),
  );
  for (const project of newestFirst) {
    const phase = phasesOf(project.id, data).find(
      (ph) => !isPhasePaid(ph, data.payments),
    );
    if (phase) return { project, phase };
  }
  return null;
}

export function currencyProblems(data: CrmData): string[] {
  const lines: string[] = [];
  for (const p of data.payments) {
    if (!p.phaseId) continue;
    const phase = data.phases.find((ph) => ph.id === p.phaseId);
    if (!phase || phase.amount.currency === p.paid.currency) continue;
    const project = data.projects.find((pr) => pr.id === phase.projectId);
    lines.push(
      `Payment on ${p.date} is in ${p.paid.currency}, but phase "${phase.name}"` +
        `${project ? ` of "${project.name}"` : ''} is in ${phase.amount.currency}. ` +
        `It does not count toward that phase.`,
    );
  }
  return lines;
}
