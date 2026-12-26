import { usd } from 'src/rules/format';

type Row = { month: string; recurring: number; project: number };
type Size = {
  W: number;
  H: number;
  left: number;
  bottom: number;
  maxBar: number;
  yearBelow: boolean;
};

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// Two drawings of the same chart. CSS shows one of them, so the text stays readable on a phone.
const WIDE: Size = {
  W: 1100,
  H: 280,
  left: 64,
  bottom: 28,
  maxBar: 48,
  yearBelow: false,
};
const NARROW: Size = {
  W: 340,
  H: 230,
  left: 46,
  bottom: 38,
  maxBar: 14,
  yearBelow: true,
};

// Round the top of the scale up to a tidy number.
function niceMax(n: number): number {
  if (n <= 0) return 1000;
  const step = 10 ** Math.floor(Math.log10(n));
  return Math.ceil(n / step) * step;
}

type PlotProps = { rows: Row[]; size: Size; className: string };

const Plot = ({ rows, size, className }: PlotProps) => {
  const { W, H, left, bottom, maxBar, yearBelow } = size;
  const top = 10;
  const plotH = H - bottom - top;
  const max = niceMax(Math.max(...rows.map((r) => r.recurring + r.project), 0));
  const slot = (W - left) / rows.length;
  const barW = Math.min(maxBar, slot * 0.56);
  const y = (v: number) => top + plotH - (v / max) * plotH;
  const ticks = [0, max / 2, max];

  return (
    <svg
      className={className}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Income per month, last 12 months"
    >
      {ticks.map((t) => (
        <g key={t}>
          <line className="grid" x1={left} x2={W} y1={y(t)} y2={y(t)} />
          <text
            className="axis"
            x={left - (yearBelow ? 6 : 10)}
            y={y(t) + 4}
            textAnchor="end"
          >
            {usd(t)}
          </text>
        </g>
      ))}
      {rows.map((r, i) => {
        const x = left + i * slot + (slot - barW) / 2;
        const recH = (r.recurring / max) * plotH;
        const prjH = (r.project / max) * plotH;
        const [yy, mm] = r.month.split('-');
        const name = MONTHS[Number(mm) - 1];
        const showYear = mm === '01' || i === 0;
        return (
          <g key={r.month}>
            <title>{`${r.month}: recurring ${usd(r.recurring)}, project ${usd(r.project)}`}</title>
            <rect
              x={x}
              y={y(r.recurring)}
              width={barW}
              height={recH}
              className="recurring"
            />
            <rect
              x={x}
              y={y(r.recurring + r.project)}
              width={barW}
              height={prjH}
              className="project-bar"
            />
            <text
              className="axis"
              x={x + barW / 2}
              y={H - bottom + 20}
              textAnchor="middle"
            >
              {showYear && !yearBelow ? `${name} ${yy.slice(2)}` : name}
            </text>
            {showYear && yearBelow && (
              <text
                className="axis"
                x={x + barW / 2}
                y={H - 4}
                textAnchor="middle"
              >
                {yy}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};

export const IncomeChart = ({ rows }: { rows: Row[] }) => {
  return (
    <div className="chart">
      <Plot rows={rows} size={WIDE} className="wide" />
      <Plot rows={rows} size={NARROW} className="narrow" />
      <div className="legend">
        <span className="sw recurring" />
        <span>Recurring (retainers)</span>
        <span className="sw project-bar" />
        <span>Project</span>
      </div>
    </div>
  );
};
