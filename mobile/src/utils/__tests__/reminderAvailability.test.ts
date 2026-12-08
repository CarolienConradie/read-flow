// RF-17: with expo-notifications absent, requestNotificationPermission wrote
// 'granted' and returned true "so the UI flow works". ProfileScreen then
// enabled the toggle and displayed "Reminder set for 8:00 AM" — a confident
// claim about something that could never happen. Worse than saving without
// firing: the UI actively misreported.

const mockSetItem = jest.fn<Promise<void>, [string, string]>(() => Promise.resolve());
const mockGetItem = jest.fn<Promise<string | null>, [string]>(() => Promise.resolve(null));
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: (k: string, v: string) => mockSetItem(k, v),
  getItem: (k: string) => mockGetItem(k),
  removeItem: jest.fn(() => Promise.resolve()),
}));

import {
  areRemindersAvailable,
  requestNotificationPermission,
  hasNotificationPermission,
} from '../notifications';

// expo-notifications is genuinely not installed, so the dynamic import inside
// the module fails for real here — no mocking needed to reach the path.
describe('when expo-notifications is unavailable', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reports reminders as unavailable', async () => {
    expect(await areRemindersAvailable()).toBe(false);
  });

  it('does not claim permission was granted', async () => {
    expect(await requestNotificationPermission()).toBe(false);
  });

  it('does not record a granted permission it cannot honour', async () => {
    await requestNotificationPermission();
    const grantedWrites = mockSetItem.mock.calls.filter(([, v]) => v === 'granted');
    expect(grantedWrites).toHaveLength(0);
  });

  it('reports no stored permission', async () => {
    expect(await hasNotificationPermission()).toBe(false);
  });
});
