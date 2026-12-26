import type { ReactNode } from 'react';

import { StatusTag } from 'src/components/status-tag';
import type { IncomeData } from 'src/components/use-income-data';
import { NumberWidget, Widget } from 'src/components/widget';
import { day, money, usd } from 'src/rules/format';
import { mrrUsd, paymentReceivedUsd, toUsd } from 'src/rules/money';
import { clientStatus, isPhasePaid, isRetainerRunning } from 'src/rules/rules';
import type { Payment, Source } from 'src/rules/types';

const SOURCE_TEXT: Record<Source, string> = {
  UPWORK: 'Upwork',
  FIVERR: 'Fiverr',
  SITE: 'Website',
  REFERRAL: 'Referral',
  LINKEDIN: 'LinkedIn',
  OTHER: 'Other',
};

const YesNo = ({ value }: { value: boolean }) =>
  value ? 'Yes' : <span className="muted">No</span>;

type ClientViewProps = {
  income: IncomeData;
  companyId: string;
  /** Shown above the tables on the income page. The Company page has its own title. */
  header?: ReactNode;
};

export const ClientView = ({ income, companyId, header }: ClientViewProps) => {
  const { data, today, rates, todayRate } = income;
  const company = data.companies.find((c) => c.id === companyId);
  if (!company)
    return (
      <>
        {header}
        <p className="empty">This client is not in Twenty.</p>
      </>
    );

  const status = clientStatus(company.id, data, today);
  const people = data.people.filter((p) => p.companyId === company.id);
  const retainers = data.retainers.filter((r) => r.companyId === company.id);
  const projects = data.projects
    .filter((p) => p.companyId === company.id)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  const payments = data.payments
    .filter((p) => p.companyId === company.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const running = retainers.filter((r) => isRetainerRunning(r, today)).length;
  const receivedUsd = (p: Payment) => paymentReceivedUsd(p, rates);

  return (
    <>
      {header}
      <div className="numbers">
        <NumberWidget
          title="Paid total"
          value={usd(payments.reduce((s, p) => s + (receivedUsd(p) ?? 0), 0))}
          note={
            payments.length
              ? `Last payment ${day(payments[0].date)}`
              : undefined
          }
        />
        <NumberWidget
          title="Per month"
          value={usd(mrrUsd(retainers, today, todayRate))}
          note={`${running} running retainer${running === 1 ? '' : 's'}`}
        />
        <NumberWidget title="Status" value={<StatusTag status={status} />} />
        <NumberWidget
          title="Source"
          value={company.source ? SOURCE_TEXT[company.source] : '-'}
        />
      </div>

      {retainers.length > 0 && (
        <Widget title="Retainers" count={retainers.length}>
          <table className="stack">
            <thead>
              <tr>
                <th>Per month</th>
                <th className="r">In USD today</th>
                <th>Start</th>
                <th>End</th>
                <th>Running</th>
              </tr>
            </thead>
            <tbody>
              {retainers.map((r) => {
                const inUsd = toUsd(r.perMonth, todayRate);
                return (
                  <tr key={r.id}>
                    <td data-label="Per month">
                      {money(r.perMonth.amount, r.perMonth.currency)}
                    </td>
                    <td data-label="In USD today" className="r">
                      {inUsd === null ? (
                        <span className="muted">no rate</span>
                      ) : (
                        usd(inUsd)
                      )}
                    </td>
                    <td data-label="Start">{day(r.startDate)}</td>
                    <td data-label="End">
                      {r.endDate ? (
                        day(r.endDate)
                      ) : (
                        <span className="muted">-</span>
                      )}
                    </td>
                    <td data-label="Running">
                      <YesNo value={isRetainerRunning(r, today)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Widget>
      )}

      {projects.length > 0 && (
        <Widget title="Projects" count={projects.length}>
          {projects.map((pr) => {
            const phases = data.phases
              .filter((ph) => ph.projectId === pr.id)
              .sort((a, b) => a.position - b.position);
            return (
              <div className="project-block" key={pr.id}>
                <h3>{pr.name}</h3>
                <div className="meta">
                  {money(pr.totalPrice.amount, pr.totalPrice.currency)} ·
                  started {day(pr.startDate)}
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Phase</th>
                      <th className="r">Amount</th>
                      <th>Invoiced</th>
                      <th>Paid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {phases.map((ph) => {
                      const under = payments.filter((p) => p.phaseId === ph.id);
                      return [
                        <tr key={ph.id}>
                          <td>{ph.name}</td>
                          <td className="r">
                            {money(ph.amount.amount, ph.amount.currency)}
                          </td>
                          <td>
                            <YesNo value={ph.invoiced} />
                          </td>
                          <td>
                            <YesNo value={isPhasePaid(ph, data.payments)} />
                          </td>
                        </tr>,
                        ...under.map((p) => (
                          <tr className="pay-under" key={p.id}>
                            <td>{day(p.date)}</td>
                            <td className="r">
                              {money(p.paid.amount, p.paid.currency)}
                            </td>
                            <td colSpan={2}>Paid by client</td>
                          </tr>
                        )),
                      ];
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </Widget>
      )}

      <Widget title="Payments" count={payments.length}>
        {payments.length === 0 ? (
          <p className="empty">No payments yet.</p>
        ) : (
          <table className="stack">
            <thead>
              <tr>
                <th>Date</th>
                <th className="r">Paid</th>
                <th className="r">Received</th>
                <th className="r">Fee</th>
                <th>Currency</th>
                <th className="r">Received in USD</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => {
                const fee =
                  p.paid.currency === p.received.currency
                    ? p.paid.amount - p.received.amount
                    : 0;
                const inUsd = receivedUsd(p);
                return (
                  <tr key={p.id}>
                    <td className="lead">{day(p.date)}</td>
                    <td data-label="Paid" className="r">
                      {Math.round(p.paid.amount).toLocaleString('en-US')}
                    </td>
                    <td data-label="Received" className="r">
                      {Math.round(p.received.amount).toLocaleString('en-US')}
                    </td>
                    <td data-label="Fee" className="r">
                      {fee ? (
                        Math.round(fee).toLocaleString('en-US')
                      ) : (
                        <span className="muted">-</span>
                      )}
                    </td>
                    <td data-label="Currency" className="muted">
                      {p.received.currency}
                    </td>
                    <td data-label="Received in USD" className="r">
                      {inUsd === null ? (
                        <span className="muted">no rate</span>
                      ) : (
                        usd(inUsd)
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Widget>

      <Widget title="Contacts" count={people.length}>
        {people.length === 0 ? (
          <p className="empty">No contacts.</p>
        ) : (
          <table className="stack">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Email</th>
              </tr>
            </thead>
            <tbody>
              {people.map((p) => (
                <tr key={p.id}>
                  <td className="lead">{p.name}</td>
                  <td data-label="Role" className="muted">
                    {p.role ?? '-'}
                  </td>
                  <td data-label="Email">
                    {p.email ? (
                      <a href={`mailto:${p.email}`}>{p.email}</a>
                    ) : (
                      <span className="muted">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Widget>
    </>
  );
};
