import { usd } from 'src/rules/format';
import { topClients } from 'src/rules/chart';
import type { ClientRow } from 'src/rules/overview';

const LIMIT = 6;

export const TopClients = ({ rows }: { rows: ClientRow[] }) => {
  const shares = topClients(rows, LIMIT);
  if (shares.length === 0) return <p className="empty">No payments yet.</p>;
  const highest = Math.max(...shares.map((share) => share.amount));

  return (
    <ul className="shares">
      {shares.map((share) => (
        <li key={share.id ?? 'others'}>
          <span className="share-name">{share.name}</span>
          <span className="share-amount">{usd(share.amount)}</span>
          <span className="share-track">
            <span
              className="share-bar"
              style={{ width: `${(share.amount / highest) * 100}%` }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
};
