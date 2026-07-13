jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
}));

import { formatReminderTime, getRandomReminderBody } from '../notifications';

describe('formatReminderTime', () => {
  it('formats morning time', () => {
    expect(formatReminderTime(8, 0)).toBe('8:00 AM');
  });

  it('formats afternoon time', () => {
    expect(formatReminderTime(15, 30)).toBe('3:30 PM');
  });

  it('formats midnight as 12 AM', () => {
    expect(formatReminderTime(0, 0)).toBe('12:00 AM');
  });

  it('formats noon as 12 PM', () => {
    expect(formatReminderTime(12, 0)).toBe('12:00 PM');
  });

  it('pads minutes with zero', () => {
    expect(formatReminderTime(9, 5)).toBe('9:05 AM');
  });
});

describe('getRandomReminderBody', () => {
  it('returns a non-empty string', () => {
    const body = getRandomReminderBody();
    expect(body.length).toBeGreaterThan(0);
  });
});
