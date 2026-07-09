import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, ViewStyle, DimensionValue } from 'react-native';
import { Colors, Radii } from '../../constants/theme';

interface SkeletonProps {
  width?: DimensionValue;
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
  }, [anim]);

  return (
    <Animated.View
      style={[
        { width, height, borderRadius, backgroundColor: Colors.border, opacity: anim },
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

export function AnalyticsSkeleton() {
  return (
    <View style={sk.container}>
      <View style={sk.col}>
        <SkeletonBlock width={140} height={26} />
        <SkeletonBlock width={200} height={14} style={{ marginTop: 6 }} />
      </View>
      <View style={sk.row}>
        <SkeletonBlock width="48%" height={72} borderRadius={Radii.lg} />
        <SkeletonBlock width="48%" height={72} borderRadius={Radii.lg} />
      </View>
      <SkeletonBlock width="100%" height={220} borderRadius={Radii.lg} />
      <SkeletonBlock width="100%" height={160} borderRadius={Radii.lg} />
      <SkeletonBlock width="100%" height={120} borderRadius={Radii.lg} />
    </View>
  );
}

export function ProfileSkeleton() {
  return (
    <View style={sk.container}>
      <View style={sk.headerCenter}>
        <SkeletonBlock width={64} height={64} borderRadius={32} />
        <SkeletonBlock width={140} height={20} style={{ marginTop: 10 }} />
        <SkeletonBlock width={180} height={14} style={{ marginTop: 6 }} />
      </View>
      <SkeletonBlock width="100%" height={100} borderRadius={Radii.lg} />
      <SkeletonBlock width="100%" height={140} borderRadius={Radii.lg} />
      <SkeletonBlock width="100%" height={100} borderRadius={Radii.lg} />
    </View>
  );
}

const sk = StyleSheet.create({
  container: { gap: 12, paddingHorizontal: 32, paddingTop: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerCenter: { alignItems: 'center', paddingVertical: 12 },
  col: { gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
});
