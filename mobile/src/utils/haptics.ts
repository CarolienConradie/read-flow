import { Platform } from 'react-native';

const isWeb = Platform.OS === 'web';

const noop = () => Promise.resolve();

let Haptics: typeof import('expo-haptics') | null = null;

if (!isWeb) {
  try {
    Haptics = require('expo-haptics');
  } catch {}
}

export const impactLight = Haptics
  ? () => Haptics!.impactAsync(Haptics!.ImpactFeedbackStyle.Light)
  : noop;

export const impactMedium = Haptics
  ? () => Haptics!.impactAsync(Haptics!.ImpactFeedbackStyle.Medium)
  : noop;

export const selection = Haptics
  ? () => Haptics!.selectionAsync()
  : noop;

export const notifySuccess = Haptics
  ? () => Haptics!.notificationAsync(Haptics!.NotificationFeedbackType.Success)
  : noop;

export const notifyWarning = Haptics
  ? () => Haptics!.notificationAsync(Haptics!.NotificationFeedbackType.Warning)
  : noop;
