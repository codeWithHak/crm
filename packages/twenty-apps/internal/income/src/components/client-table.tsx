import { usd } from 'src/rules/format';
import type { ClientRow } from 'src/rules/overview';

const STATUS_TEXT = {
  active: 'Active',
  pipeline: 'Pipeline',
  past: 'Past',
} as const;

type ClientTableProps = {
  rows: ClientRow[];
  onOpenClient: (companyId: string) => void;
};

export const ClientTable = ({ rows, onOpenClient }: ClientTableProps) => {
  if (rows.length === 0)
    return (
      <p className="empty">
        No clients yet. Add companies and deals in Twenty.
      </p>
    );
  return (
    <table className="stack">
      <thead>
        <tr>
          <th>Name</th>
          <th>Status</th>
          <th>Type</th>
          <th className="r">Per month</th>
          <th className="r">Paid total</th>
          <th>Current phase</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((c) => (
          <tr key={c.id}>
            <td className="name lead">
              <button
                type="button"
                className="link"
                onClick={() => onOpenClient(c.id)}
              >
                {c.name}
              </button>
            </td>
            <td data-label="Status" className={`status-${c.status}`}>
              {STATUS_TEXT[c.status]}
            </td>
            <td data-label="Type" className="muted">
              {c.type}
            </td>
            <td data-label="Per month" className="r">
              {c.perMonthUsd ? (
                usd(c.perMonthUsd)
              ) : (
                <span className="muted">-</span>
              )}
            </td>
            <td data-label="Paid total" className="r">
              {usd(c.paidTotalUsd)}
            </td>
            <td data-label="Current phase">{c.current}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
