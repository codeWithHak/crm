export const usd = (amount: number) =>
  `$${Math.round(amount).toLocaleString('en-US')}`;

export const money = (amount: number, currency: string) =>
  currency === 'USD'
    ? usd(amount)
    : `${currency} ${Math.round(amount).toLocaleString('en-US')}`;

export const MONTHS = [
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

// A calendar date (YYYY-MM-DD) as Twenty writes it. No time zone is involved.
export const day = (date: string) => {
  const [year, month, dayOfMonth] = date.split('-').map(Number);
  return dayOfMonth ? `${MONTHS[month - 1]} ${dayOfMonth}, ${year}` : date;
};
