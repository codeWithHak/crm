import { describe, expect, it } from 'vitest';

import { day } from '../format';

describe('day', () => {
  it.each([
    ['2026-12-01', 'Dec 1, 2026'],
    ['2026-01-31', 'Jan 31, 2026'],
  ])('writes %s as %s, the way Twenty does', (date, text) => {
    expect(day(date)).toBe(text);
  });

  it('leaves text that is not a date as it is', () => {
    expect(day('')).toBe('');
  });
});
