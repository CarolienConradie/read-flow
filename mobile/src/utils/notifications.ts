import AsyncStorage from '@react-native-async-storage/async-storage';

// Lightweight notification scheduler using AsyncStorage.
// When expo-notifications is available (add via: npx expo install expo-notifications),
// swap the stub implementations below with the real API calls.

const PERM_KEY  = '@readflow_notif_permission';
const SCHED_KEY = '@readflow_notif_scheduled';

export interface ReminderConfig {
  hour: number;
  minute: number;
  enabled: boolean;
}

/**
 * Request notification permissions.
 * Returns true if granted (or already granted).
 * Stub: always resolves true until expo-notifications is installed.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    // Real implementation:
    // const { Notifications } = await import('expo-notifications');
    // const { status } = await Notifications.requestPermissionsAsync();
    // const granted = status === 'granted';
    // await AsyncStorage.setItem(PERM_KEY, granted ? 'granted' : 'denied');
    // return granted;

    await AsyncStorage.setItem(PERM_KEY, 'granted');
    return true;
  } catch {
    return false;
  }
}

export async function hasNotificationPermission(): Promise<boolean> {
  const stored = await AsyncStorage.getItem(PERM_KEY);
  return stored === 'granted';
}

/**
 * Schedule a daily reading reminder at the given hour:minute.
 * Cancels any existing scheduled reminder first.
 */
export async function scheduleDailyReminder(config: ReminderConfig): Promise<void> {
  if (!config.enabled) {
    await cancelDailyReminder();
    return;
  }

  // Persist config so the UI can show current state
  await AsyncStorage.setItem(SCHED_KEY, JSON.stringify(config));

  // Real implementation:
  // const { Notifications } = await import('expo-notifications');
  // await Notifications.cancelAllScheduledNotificationsAsync();
  // await Notifications.scheduleNotificationAsync({
  //   content: {
  //     title: 'Reading Flow',
  //     body: getRandomReminderBody(),
  //     sound: true,
  //   },
  //   trigger: {
  //     type: Notifications.SchedulableTriggerInputTypes.DAILY,
  //     hour: config.hour,
  //     minute: config.minute,
  //   },
  // });
}

export async function cancelDailyReminder(): Promise<void> {
  await AsyncStorage.removeItem(SCHED_KEY);
  // Real: await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function getScheduledReminder(): Promise<ReminderConfig | null> {
  const stored = await AsyncStorage.getItem(SCHED_KEY);
  return stored ? JSON.parse(stored) : null;
}

const REMINDER_BODIES = [
  'Your daily reading session is waiting. 2 minutes is all it takes.',
  "Ready to train your reading? Let's go.",
  "Consistency beats intensity. One session today.",
  "Your streak is counting on you. Time to read.",
  "The best readers practise daily. Your session awaits.",
];

export function getRandomReminderBody(): string {
  return REMINDER_BODIES[Math.floor(Math.random() * REMINDER_BODIES.length)];
}

export function formatReminderTime(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  const m = String(minute).padStart(2, '0');
  return `${h}:${m} ${period}`;
}
