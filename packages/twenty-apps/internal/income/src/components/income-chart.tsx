import { axisUsd, moneyTicks } from 'src/rules/chart';
import { MONTHS, usd } from 'src/rules/format';

type Row = { month: string; recurring: number; project: number };

export const IncomeChart = ({ rows }: { rows: Row[] }) => {
  const ticks = moneyTicks(
    Math.max(...rows.map((r) => r.recurring + r.project), 0),
  );
  const top = ticks[ticks.length - 1];

  return (
    <div className="chart">
      <div className="plot">
        {ticks.map((tick) => (
          <div
            key={tick}
            className="tick"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            <span>{axisUsd(tick)}</span>
          </div>
        ))}
        <div className="months">
          {rows.map((r, i) => {
            const [year, month] = r.month.split('-');
            const name = MONTHS[Number(month) - 1];
            const total = r.recurring + r.project;
            // From the sixth month on, a box on the right would not fit on a small phone.
            const side = i < 5 ? 'after' : 'before';
            return (
              <div
                key={r.month}
                className="month"
                role="img"
                tabIndex={0}
                aria-label={`${name} ${year}: recurring ${usd(r.recurring)}, project ${usd(r.project)}, total ${usd(total)}`}
              >
                <div
                  className="bar"
                  style={{ height: `${(total / top) * 100}%` }}
                >
                  {r.project > 0 && (
                    <span className="project" style={{ flexGrow: r.project }} />
                  )}
                  {r.recurring > 0 && (
                    <span
                      className="recurring"
                      style={{ flexGrow: r.recurring }}
                    />
                  )}
                </div>
                <div className="month-name">
                  {name}
                  {(i === 0 || month === '01') && <small>{year}</small>}
                </div>
                <div className={`tip ${side}`}>
                  <b>
                    {name} {year}
                  </b>
                  <span>
                    <i className="recurring" /> Recurring
                    <em>{usd(r.recurring)}</em>
                  </span>
                  <span>
                    <i className="project" /> Project
                    <em>{usd(r.project)}</em>
                  </span>
                  <span className="total">
                    Total
                    <em>{usd(total)}</em>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="legend">
        <span>
          <i className="recurring" /> Recurring (retainers)
        </span>
        <span>
          <i className="project" /> Project
        </span>
      </div>
    </div>
  );
};
