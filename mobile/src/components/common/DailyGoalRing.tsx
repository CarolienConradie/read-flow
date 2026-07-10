import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors, Typography } from '../../constants/theme';

interface DailyGoalRingProps {
  progress: number;     // 0–1
  completed: boolean;
  todaySessions: number;
  targetSessions: number;
  size?: number;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function DailyGoalRing({
  progress,
  completed,
  todaySessions,
  targetSessions,
  size = 88,
}: DailyGoalRingProps) {
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const animProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animProgress, {
      toValue: Math.min(progress, 1),
      duration: 900,
      useNativeDriver: false,
    }).start();
  }, [progress, animProgress]);

  const strokeDashoffset = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  const trackColor = Colors.border;
  const fillColor  = completed ? Colors.success : Colors.accent;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.svg}>
        {/* Track */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress arc */}
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={fillColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>

      <View style={styles.center}>
        {completed ? (
          <Text style={[styles.checkmark, { color: fillColor }]}>✓</Text>
        ) : (
          <>
            <Text style={styles.count}>{todaySessions}</Text>
            <Text style={styles.divider}>/{targetSessions}</Text>
          </>
        )}
        <Text style={styles.label}>{completed ? 'Done' : 'Today'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  svg: { position: 'absolute', top: 0, left: 0 },
  center: { alignItems: 'center', gap: 0 },
  count: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text,
    lineHeight: Typography.fontSizes.lg * 1.1,
  },
  divider: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.textTertiary,
    lineHeight: Typography.fontSizes.xs * 1.2,
  },
  checkmark: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold,
  },
  label: {
    fontSize: 9,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
});
