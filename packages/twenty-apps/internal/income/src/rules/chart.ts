// The steps of a money scale: 0 up to a round number that covers the highest bar.
export function moneyTicks(max: number): number[] {
  if (max <= 0) return [0, 250, 500, 750, 1000];
  const rough = max / 5;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step = unit * ([1, 2, 5].find((n) => n * unit >= rough) ?? 10);
  const count = Math.ceil(max / step);
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

// Short money text for a scale, for example $1.5k.
export function axisUsd(amount: number): string {
  if (amount >= 1_000_000) return `$${amount / 1_000_000}m`;
  if (amount >= 1000) return `$${amount / 1000}k`;
  return `$${amount}`;
}

export type ClientShare = { id: string | null; name: string; amount: number };

// The clients who paid the most. Clients past the limit share the last row.
export function topClients(
  clients: { id: string; name: string; paidTotalUsd: number }[],
  limit: number,
): ClientShare[] {
  const paid = clients
    .filter((client) => client.paidTotalUsd > 0)
    .map(({ id, name, paidTotalUsd }) => ({ id, name, amount: paidTotalUsd }))
    .sort((a, b) => b.amount - a.amount);
  if (paid.length <= limit) return paid;
  const rest = paid.slice(limit - 1);
  return [
    ...paid.slice(0, limit - 1),
    {
      id: null,
      name: `${rest.length} others`,
      amount: rest.reduce((sum, client) => sum + client.amount, 0),
    },
  ];
}
