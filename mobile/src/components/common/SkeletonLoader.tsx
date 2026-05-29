import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, ViewStyle } from 'react-native';
import { Colors, Radii } from '../../constants/theme';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function SkeletonBlock({ width = '100%', height = 16, borderRadius = Radii.sm, style }: SkeletonProps) {
  const anim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  return (
    <Animated.View
      style={[
        { width: width as any, height, borderRadius, backgroundColor: Colors.border, opacity: anim },
        style,
      ]}
    />
  );
}

export function HomeSkeleton() {
  return (
    <View style={sk.container}>
      {/* Header */}
      <View style={sk.header}>
        <View style={sk.col}>
          <SkeletonBlock width={80} height={14} />
          <SkeletonBlock width={160} height={28} style={{ marginTop: 6 }} />
        </View>
        <SkeletonBlock width={56} height={32} borderRadius={Radii.full} />
      </View>

      {/* CTA */}
      <SkeletonBlock width="100%" height={88} borderRadius={Radii.xl} style={{ marginTop: 4 }} />

      {/* Stats row */}
      <View style={sk.row}>
        <SkeletonBlock width="48%" height={80} borderRadius={Radii.lg} />
        <SkeletonBlock width="48%" height={80} borderRadius={Radii.lg} />
      </View>
      <View style={sk.row}>
        <SkeletonBlock width="48%" height={80} borderRadius={Radii.lg} />
        <SkeletonBlock width="48%" height={80} borderRadius={Radii.lg} />
      </View>

      {/* Chart */}
      <SkeletonBlock width="100%" height={180} borderRadius={Radii.lg} />

      {/* Sessions */}
      {[1, 2, 3].map(i => (
        <SkeletonBlock key={i} width="100%" height={60} borderRadius={Radii.md} />
      ))}
    </View>
  );
}

const sk = StyleSheet.create({
  container: { gap: 12, paddingHorizontal: 32, paddingTop: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  col: { gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
});
