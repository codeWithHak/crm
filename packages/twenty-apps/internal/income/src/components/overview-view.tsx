import { ClientTable } from 'src/components/client-table';
import { IncomeChart } from 'src/components/income-chart';
import { TopClients } from 'src/components/top-clients';
import type { IncomeData } from 'src/components/use-income-data';
import { NumberWidget, Widget } from 'src/components/widget';
import { day, usd } from 'src/rules/format';
import { buildOverview } from 'src/rules/overview';

type OverviewViewProps = {
  income: IncomeData;
  onOpenClient: (companyId: string) => void;
};

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export const OverviewView = ({ income, onOpenClient }: OverviewViewProps) => {
  const { data, today, rates, todayRate } = income;
  const overview = buildOverview(data, today, rates, todayRate);

  return (
    <>
      <div className="numbers">
        <NumberWidget
          title="MRR"
          value={usd(overview.mrr)}
          note={count(overview.runningRetainers, 'running retainer')}
        />
        <NumberWidget
          title="Income this month"
          value={usd(overview.incomeThisMonth)}
          note={`Last month ${usd(overview.incomeLastMonth)}`}
        />
        <NumberWidget
          title="Active clients"
          value={overview.activeCount}
          note={count(overview.pastCount, 'past client')}
        />
        <NumberWidget
          title="Pipeline value"
          value={usd(overview.pipelineValue)}
          note={count(overview.openDeals, 'open deal')}
        />
      </div>

      <div className="split">
        <Widget title="Income per month">
          <IncomeChart rows={overview.series} />
        </Widget>
        <Widget title="Paid by client, all time">
          <TopClients rows={overview.clients} />
        </Widget>
      </div>

      <Widget title="Clients" count={overview.clients.length}>
        <ClientTable rows={overview.clients} onOpenClient={onOpenClient} />
      </Widget>

      {overview.problems.length > 0 && (
        <Widget title="Data to fix" count={overview.problems.length}>
          <ul className="problems">
            {overview.problems.map((problem, index) => (
              <li key={index}>{problem}</li>
            ))}
          </ul>
        </Widget>
      )}

      <p className="footnote">
        All amounts in US dollars, as received. Today is {day(today)}.
        {todayRate === null &&
          ' No PKR rate today, so rupee retainers count as $0 in MRR.'}
      </p>
    </>
  );
};
