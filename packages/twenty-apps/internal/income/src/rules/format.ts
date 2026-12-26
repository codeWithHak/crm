export const usd = (amount: number) =>
  `$${Math.round(amount).toLocaleString('en-US')}`;

export const money = (amount: number, currency: string) =>
  currency === 'USD'
    ? usd(amount)
    : `${currency} ${Math.round(amount).toLocaleString('en-US')}`;
