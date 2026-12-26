export type Currency = 'USD' | 'PKR';
export type Money = { amount: number; currency: Currency };
export type Source =
  'UPWORK' | 'FIVERR' | 'SITE' | 'REFERRAL' | 'LINKEDIN' | 'OTHER';
export type DealStage = 'LEAD' | 'TALKING' | 'PROPOSAL_SENT' | 'WON' | 'LOST';
export type Company = { id: string; name: string; source: Source | null };
export type Person = {
  id: string;
  companyId: string | null;
  name: string;
  email: string | null;
  role: string | null;
};
export type Deal = {
  id: string;
  companyId: string | null;
  stage: DealStage;
  expectedValue: Money | null;
};
export type Retainer = {
  id: string;
  companyId: string;
  perMonth: Money;
  startDate: string;
  endDate: string | null;
};
export type Project = {
  id: string;
  companyId: string;
  name: string;
  totalPrice: Money;
  startDate: string;
};
export type Phase = {
  id: string;
  projectId: string;
  name: string;
  amount: Money;
  invoiced: boolean;
  position: number;
};
export type Payment = {
  id: string;
  companyId: string;
  date: string;
  paid: Money;
  received: Money;
  receivedUsd: number | null;
  retainerId: string | null;
  phaseId: string | null;
};
export type CrmData = {
  companies: Company[];
  people: Person[];
  deals: Deal[];
  retainers: Retainer[];
  projects: Project[];
  phases: Phase[];
  payments: Payment[];
  /** Plain-English problems found while reading the records (missing fields, unknown currency). */
  issues?: string[];
};
export type ClientStatus = 'active' | 'pipeline' | 'past';
