import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { z } from 'zod';
import { logger } from './logger';

const reminderSchema = z.object({
  hour: z.number().int().min(0).max(23),
  minute: z.number().int().min(0).max(59),
  enabled: z.boolean(),
});

// Daily reading reminders via local notifications.
//
// `expo-notifications` is an OPTIONAL native dependency. Until it is installed
// (`npx expo install expo-notifications`) AND the app runs in a dev/production
// build (Expo Go dropped notification support in SDK 53+), every call here
// degrades gracefully to a no-op — the reminder config is still persisted, so
// the Profile UI behaves correctly, and real scheduling switches on automatically
// once the package is present.

const PERM_KEY = '@readflow_notif_permission';
const SCHED_KEY = '@readflow_notif_scheduled';

export interface ReminderConfig {
  hour: number;
  minute: number;
  enabled: boolean;
}

// Lazily resolve the optional native module exactly once, configuring the
// foreground handler + Android channel on first successful load.
// Loose shape for the parts of expo-notifications we use — the real module is
// optional and may not be installed, so we intentionally don't import its types.
interface NotificationsModule {
  setNotificationHandler: (handler: unknown) => void;
  getPermissionsAsync: () => Promise<{ granted: boolean; canAskAgain?: boolean }>;
  requestPermissionsAsync: () => Promise<{ granted: boolean }>;
  setNotificationChannelAsync: (id: string, opts: Record<string, unknown>) => Promise<void>;
  cancelAllScheduledNotificationsAsync: () => Promise<void>;
  scheduleNotificationAsync: (opts: Record<string, unknown>) => Promise<string>;
  AndroidImportance?: { DEFAULT?: number };
  SchedulableTriggerInputTypes: { DAILY: string };
}

let cached: NotificationsModule | null | undefined;
let handlerConfigured = false;

async function getNotifications(): Promise<NotificationsModule | null> {
  if (cached !== undefined) return cached;
  try {
    // @ts-expect-error — optional dependency; may not be installed yet
    const mod: NotificationsModule = await import('expo-notifications');
    if (!handlerConfigured) {
      mod.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });
      handlerConfigured = true;
    }
    cached = mod;
  } catch {
    cached = null; // not installed — graceful no-op
  }
  return cached;
}

/** Request notification permission. Returns true if granted. */
export async function requestNotificationPermission(): Promise<boolean> {
  const N = await getNotifications();

  // Package not installed yet: treat as granted so the UI flow works; real
  // permission is requested once the dev build has the module.
  if (!N) {
    await AsyncStorage.setItem(PERM_KEY, 'granted');
    return true;
  }

  try {
    const current = await N.getPermissionsAsync();
    let granted = current.granted === true;
    if (!granted && current.canAskAgain !== false) {
      const req = await N.requestPermissionsAsync();
      granted = req.granted === true;
    }
    if (granted && Platform.OS === 'android') {
      await N.setNotificationChannelAsync('default', {
        name: 'Reading reminders',
        importance: N.AndroidImportance?.DEFAULT ?? 3,
      });
    }
    await AsyncStorage.setItem(PERM_KEY, granted ? 'granted' : 'denied');
    return granted;
  } catch {
    return false;
  }
}

export async function hasNotificationPermission(): Promise<boolean> {
  const stored = await AsyncStorage.getItem(PERM_KEY);
  return stored === 'granted';
}

/** Schedule a daily reading reminder at hour:minute, replacing any existing one. */
export async function scheduleDailyReminder(config: ReminderConfig): Promise<void> {
  // Persist config first so the Profile UI always reflects the chosen state.
  await AsyncStorage.setItem(SCHED_KEY, JSON.stringify(config));

  const N = await getNotifications();
  if (!N) return; // no-op until the native module is installed

  try {
    await N.cancelAllScheduledNotificationsAsync();
    if (!config.enabled) return;

    await N.scheduleNotificationAsync({
      content: {
        title: 'ReadFlow',
        body: getRandomReminderBody(),
        sound: false,
      },
      trigger: {
        type: N.SchedulableTriggerInputTypes.DAILY,
        hour: config.hour,
        minute: config.minute,
      },
    });
  } catch {
    // scheduling failed (e.g. permission revoked) — config stays persisted
  }
}

export async function cancelDailyReminder(): Promise<void> {
  await AsyncStorage.removeItem(SCHED_KEY);
  const N = await getNotifications();
  if (!N) return;
  try {
    await N.cancelAllScheduledNotificationsAsync();
  } catch {
    // ignore
  }
}

export async function getScheduledReminder(): Promise<ReminderConfig | null> {
  const stored = await AsyncStorage.getItem(SCHED_KEY);
  if (!stored) return null;
  try {
    const parsed = reminderSchema.safeParse(JSON.parse(stored));
    if (parsed.success) return parsed.data;
    logger.warn('[notifications] reminder schema mismatch — clearing', parsed.error.issues);
  } catch (err) {
    logger.warn('[notifications] reminder JSON invalid — clearing', err);
  }
  await AsyncStorage.removeItem(SCHED_KEY);
  return null;
}

const REMINDER_BODIES = [
  'A 10-minute read sharpens more than you think. Ready?',
  'Read better, remember more — your session is waiting.',
  'Consistency beats intensity. One short session today.',
  'Keep your streak alive with a quick read.',
  'A few minutes of focused reading — your brain will thank you.',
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
