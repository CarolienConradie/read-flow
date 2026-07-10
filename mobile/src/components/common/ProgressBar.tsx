import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, ViewStyle } from 'react-native';
import { Colors, Radii } from '../../constants/theme';

interface ProgressBarProps {
  progress: number;
  color?: string;
  height?: number;
  animated?: boolean;
  style?: ViewStyle;
}

export default function ProgressBar({
  progress,
  color = Colors.accent,
  height = 6,
  animated = true,
  style,
}: ProgressBarProps) {
  const animValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (animated) {
      Animated.spring(animValue, {
        toValue: Math.min(Math.max(progress, 0), 1),
        useNativeDriver: false,
        tension: 60,
        friction: 8,
      }).start();
    } else {
      animValue.setValue(Math.min(Math.max(progress, 0), 1));
    }
  }, [progress, animated, animValue]);

  const width = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.track, { height }, style]}>
      <Animated.View style={[styles.fill, { width, backgroundColor: color, height }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: Radii.full,
    overflow: 'hidden',
    width: '100%',
  },
  fill: {
    borderRadius: Radii.full,
  },
});
