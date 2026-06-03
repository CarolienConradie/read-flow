import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Radii } from '../constants/theme';
import {
  Button,
  Card,
  Input,
  ProgressBar,
  StatCard,
  DailyGoalRing,
  WpmChart,
  SkeletonBlock,
} from '../components/common';
import WpmLineChart from '../components/charts/WpmLineChart';
import ComprehensionBarChart from '../components/charts/ComprehensionBarChart';
import ConsistencyHeatmap from '../components/charts/ConsistencyHeatmap';
import { computeAnalytics } from '../utils/analytics';
import { ReadingSession, DifficultyLevel } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// A dev-only gallery that renders the design tokens and every reusable component
// in its key states — true-to-native, no extra dependencies. Reached from the
// Profile screen (only in __DEV__ builds).
// ─────────────────────────────────────────────────────────────────────────────

const DIFFS: DifficultyLevel[] = ['beginner', 'intermediate', 'advanced'];
const GRADES = ['S', 'A', 'B', 'C'];

// Mock sessions spread over ~10 weeks so the analytics charts have real shape.
function makeMockSessions(): ReadingSession[] {
  const now = Date.now();
  const out: ReadingSession[] = [];
  for (let i = 0; i < 30; i++) {
    const daysAgo = Math.round(i * 2.3);
    const wpm = 170 + Math.round(Math.sin(i / 2.5) * 35) + i * 2;
    const comprehensionScore = 55 + ((i * 9) % 40);
    out.push({
      id: `mock_${i}`,
      userId: 'dev',
      passageId: `p${(i % 30) + 1}`,
      wpm,
      effectiveWpm: Math.round((wpm * comprehensionScore) / 100),
      comprehensionScore,
      timeTaken: 80 + (i % 5) * 12,
      difficultyLevel: DIFFS[i % 3],
      adjustedScore: Math.round(0.4 * Math.min(wpm / 350, 1) * 100 + 0.6 * comprehensionScore),
      grade: GRADES[i % 4],
      validity: 'valid',
      createdAt: new Date(now - daysAgo * 86_400_000).toISOString(),
    });
  }
  return out;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <Text style={styles.itemLabel}>{children}</Text>;
}

export default function ComponentGallery({ onClose }: { onClose: () => void }) {
  const mock = useMemo(makeMockSessions, []);
  const metrics = useMemo(() => computeAnalytics(mock), [mock]);
  const noop = () => {};

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>DEV</Text>
          <Text style={styles.title}>Component Gallery</Text>
        </View>
        <TouchableOpacity onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Text style={styles.close}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* ── Colors ── */}
        <Section title="Colors">
          <View style={styles.swatchGrid}>
            {Object.entries(Colors).map(([name, value]) => (
              <View key={name} style={styles.swatch}>
                <View style={[styles.swatchChip, { backgroundColor: value as string }]} />
                <Text style={styles.swatchName}>{name}</Text>
                <Text style={styles.swatchHex}>{value as string}</Text>
              </View>
            ))}
          </View>
        </Section>

        {/* ── Typography ── */}
        <Section title="Typography">
          {Object.entries(Typography.fontSizes).map(([name, size]) => (
            <View key={name} style={styles.typeRow}>
              <Text style={styles.typeMeta}>{name} · {size}</Text>
              <Text style={{ fontSize: size as number, color: Colors.text }}>Read better</Text>
            </View>
          ))}
          <View style={styles.weightRow}>
            {Object.entries(Typography.fontWeights).map(([name, weight]) => (
              <Text key={name} style={{ fontWeight: weight, color: Colors.text, fontSize: Typography.fontSizes.base }}>
                {name}
              </Text>
            ))}
          </View>
        </Section>

        {/* ── Spacing & Radii ── */}
        <Section title="Spacing & Radii">
          <Label>Spacing scale</Label>
          {Object.entries(Spacing).map(([name, value]) => (
            <View key={name} style={styles.scaleRow}>
              <Text style={styles.scaleName}>{name}</Text>
              <View style={[styles.scaleBar, { width: value as number }]} />
              <Text style={styles.scaleVal}>{value as number}</Text>
            </View>
          ))}
          <Label>Radii</Label>
          <View style={styles.radiiRow}>
            {Object.entries(Radii).map(([name, value]) => (
              <View key={name} style={styles.radiiItem}>
                <View style={[styles.radiiChip, { borderRadius: Math.min(value as number, 28) }]} />
                <Text style={styles.swatchName}>{name}</Text>
              </View>
            ))}
          </View>
        </Section>

        {/* ── Buttons ── */}
        <Section title="Button — variants">
          <View style={styles.stack}>
            <Button label="Primary" variant="primary" onPress={noop} />
            <Button label="Secondary" variant="secondary" onPress={noop} />
            <Button label="Ghost" variant="ghost" onPress={noop} />
            <Button label="Danger" variant="danger" onPress={noop} />
          </View>
        </Section>
        <Section title="Button — sizes & states">
          <View style={styles.stack}>
            <Button label="Small" size="sm" onPress={noop} />
            <Button label="Medium" size="md" onPress={noop} />
            <Button label="Large" size="lg" onPress={noop} />
            <Button label="Loading" loading onPress={noop} />
            <Button label="Disabled" disabled onPress={noop} />
            <Button label="Full width" fullWidth onPress={noop} />
          </View>
        </Section>

        {/* ── Inputs ── */}
        <Section title="Input">
          <View style={styles.stack}>
            <Input placeholder="Plain placeholder" />
            <Input label="With label" placeholder="you@example.com" />
            <Input label="With value" defaultValue="Reader" />
            <Input label="Password" placeholder="••••••" secureTextEntry secureToggle />
            <Input label="Error state" defaultValue="bad@input" error="That doesn't look right" />
          </View>
        </Section>

        {/* ── Cards ── */}
        <Section title="Card">
          <View style={styles.stack}>
            <Card><Text style={styles.cardText}>Default card (bordered, padded)</Text></Card>
            <Card elevated><Text style={styles.cardText}>Elevated card (shadow)</Text></Card>
            <Card padded={false}><Text style={[styles.cardText, { padding: Spacing.base }]}>padded=false</Text></Card>
          </View>
        </Section>

        {/* ── StatCard ── */}
        <Section title="StatCard">
          <View style={styles.row}>
            <StatCard label="Effective Speed" value={248} unit="wpm" accentColor={Colors.accent} />
            <StatCard label="Comprehension" value={86} unit="%" />
          </View>
          <View style={styles.row}>
            <StatCard label="Sessions" value={42} subtext="all time" />
            <StatCard label="Empty" value="—" />
          </View>
        </Section>

        {/* ── ProgressBar ── */}
        <Section title="ProgressBar">
          <Label>25% · 50% · 100%</Label>
          <ProgressBar progress={0.25} animated={false} />
          <ProgressBar progress={0.5} animated={false} color={Colors.success} style={{ marginTop: Spacing.sm }} />
          <ProgressBar progress={1} animated={false} color={Colors.streak} height={10} style={{ marginTop: Spacing.sm }} />
        </Section>

        {/* ── DailyGoalRing ── */}
        <Section title="DailyGoalRing">
          <View style={[styles.row, { justifyContent: 'space-around' }]}>
            <DailyGoalRing progress={0} completed={false} todaySessions={0} targetSessions={3} />
            <DailyGoalRing progress={0.66} completed={false} todaySessions={2} targetSessions={3} />
            <DailyGoalRing progress={1} completed todaySessions={3} targetSessions={3} />
          </View>
        </Section>

        {/* ── Skeletons ── */}
        <Section title="Skeleton">
          <SkeletonBlock width="100%" height={16} />
          <SkeletonBlock width="60%" height={16} style={{ marginTop: Spacing.sm }} />
          <SkeletonBlock width="100%" height={64} borderRadius={Radii.lg} style={{ marginTop: Spacing.sm }} />
        </Section>

        {/* ── Charts (driven by mock analytics) ── */}
        <Section title="WpmChart">
          <Card><WpmChart sessions={mock} /></Card>
        </Section>
        <Section title="WpmLineChart">
          <Card><WpmLineChart weeklyStats={metrics.weeklyStats} peakWpm={metrics.peakWpm} /></Card>
        </Section>
        <Section title="ComprehensionBarChart">
          <Card><ComprehensionBarChart weeklyStats={metrics.weeklyStats} /></Card>
        </Section>
        <Section title="ConsistencyHeatmap">
          <Card>
            <ConsistencyHeatmap dailyActivity={metrics.dailyActivity} consistencyScore={metrics.consistencyScore} />
          </Card>
        </Section>

        <View style={{ height: Spacing['4xl'] }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing['2xl'],
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  kicker: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.bold, color: Colors.accent, letterSpacing: Typography.letterSpacing.widest },
  title: { fontSize: Typography.fontSizes.xl, fontWeight: Typography.fontWeights.bold, color: Colors.text },
  close: { fontSize: Typography.fontSizes.lg, color: Colors.textSecondary },

  scroll: { padding: Spacing['2xl'], gap: Spacing['2xl'] },

  section: { gap: Spacing.sm },
  sectionTitle: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: Typography.letterSpacing.wider,
  },
  sectionBody: { gap: Spacing.sm },

  stack: { gap: Spacing.sm },
  row: { flexDirection: 'row', gap: Spacing.sm },
  itemLabel: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },

  // Colors
  swatchGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  swatch: { width: '30%', gap: 4 },
  swatchChip: { height: 44, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.border },
  swatchName: { fontSize: Typography.fontSizes.xs, color: Colors.text, fontWeight: Typography.fontWeights.medium },
  swatchHex: { fontSize: 9, color: Colors.textTertiary },

  // Typography
  typeRow: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight, paddingBottom: Spacing.xs, gap: 2 },
  typeMeta: { fontSize: 9, color: Colors.textTertiary },
  weightRow: { flexDirection: 'row', gap: Spacing.base, flexWrap: 'wrap', marginTop: Spacing.xs },

  // Scales
  scaleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  scaleName: { width: 32, fontSize: Typography.fontSizes.xs, color: Colors.textSecondary },
  scaleBar: { height: 12, backgroundColor: Colors.accent, borderRadius: 3 },
  scaleVal: { fontSize: 9, color: Colors.textTertiary },
  radiiRow: { flexDirection: 'row', gap: Spacing.base, flexWrap: 'wrap', marginTop: Spacing.xs },
  radiiItem: { alignItems: 'center', gap: 4 },
  radiiChip: { width: 44, height: 44, backgroundColor: Colors.accent },

  cardText: { fontSize: Typography.fontSizes.base, color: Colors.text },
});
