import { ClientChip } from 'src/components/client-chip';
import { StatusTag } from 'src/components/status-tag';
import { usd } from 'src/rules/format';
import type { ClientRow } from 'src/rules/overview';

const TYPE_TEXT = {
  retainer: 'Retainer',
  project: 'Project',
  both: 'Retainer and project',
  '-': '-',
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
          <th>Current phase</th>
          <th className="r">Per month</th>
          <th className="r">Paid total</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((c) => (
          <tr key={c.id}>
            <td className="lead">
              <ClientChip
                id={c.id}
                name={c.name}
                onOpen={() => onOpenClient(c.id)}
              />
            </td>
            <td data-label="Status">
              <StatusTag status={c.status} />
            </td>
            <td data-label="Type">{TYPE_TEXT[c.type]}</td>
            <td data-label="Current phase">
              {c.current === 'done' ? 'Done' : c.current}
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
          </tr>
        ))}
      </tbody>
    </table>
  );
};
