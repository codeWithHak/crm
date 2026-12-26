import { ClientTable } from 'src/components/client-table';
import { IncomeChart } from 'src/components/income-chart';
import type { IncomeData } from 'src/components/use-income-data';
import { usd } from 'src/rules/format';
import { buildOverview } from 'src/rules/overview';

type OverviewViewProps = {
  income: IncomeData;
  onOpenClient: (companyId: string) => void;
};

export const OverviewView = ({ income, onOpenClient }: OverviewViewProps) => {
  const { data, today, rates, todayRate } = income;
  const overview = buildOverview(data, today, rates, todayRate);

  return (
    <>
      <h1>
        Clients and <span className="g">revenue</span>
      </h1>
      <p className="sub">
        All amounts in US dollars, as received. Today is {today}
        {todayRate === null
          ? '. No PKR rate today, so rupee retainers count as $0 in MRR.'
          : '.'}
      </p>

      <div className="numbers">
        <div className="num">
          <div className="label">MRR</div>
          <div className="value">{usd(overview.mrr)}</div>
        </div>
        <div className="num">
          <div className="label">Income this month</div>
          <div className="value">{usd(overview.incomeThisMonth)}</div>
        </div>
        <div className="num">
          <div className="label">Active clients</div>
          <div className="value">
            {overview.activeCount}
            <span className="note">({overview.pastCount} past)</span>
          </div>
        </div>
        <div className="num">
          <div className="label">Pipeline value</div>
          <div className="value">{usd(overview.pipelineValue)}</div>
        </div>
      </div>

      <section>
        <h2>Income per month</h2>
        <IncomeChart rows={overview.series} />
      </section>

      <section>
        <h2>Clients</h2>
        <ClientTable rows={overview.clients} onOpenClient={onOpenClient} />
      </section>

      {overview.problems.length > 0 && (
        <section>
          <h2>Data to fix</h2>
          <ul className="problems">
            {overview.problems.map((problem, index) => (
              <li key={index}>{problem}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
};
