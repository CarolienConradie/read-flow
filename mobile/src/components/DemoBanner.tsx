import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, Spacing } from '../constants/theme';
import { DEMO_BANNER_TEXT } from '../config/appMode';

/**
 * The strip across the top of the public demo build, so nobody mistakes the
 * seeded reader for a real account or expects their progress to follow them.
 * Rendered only when EXPO_PUBLIC_DEMO=1 (see App.tsx).
 */
export default function DemoBanner() {
  return (
    <View style={styles.banner} accessibilityRole="alert" testID="demo-banner">
      <Text style={styles.text}>{DEMO_BANNER_TEXT}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.xs + 2,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
  },
  text: {
    color: Colors.textInverse,
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semibold,
    textAlign: 'center',
  },
});
