import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Radii, Shadows } from '../constants/theme';
import { useProgressStore } from '../store/progressStore';
import { AnalyticsSkeleton } from '../components/common';
import { computeAnalytics } from '../utils/analytics';
import { generateInsights, Insight } from '../utils/insights';
import WpmLineChart from '../components/charts/WpmLineChart';
import ComprehensionBarChart from '../components/charts/ComprehensionBarChart';
import ConsistencyHeatmap from '../components/charts/ConsistencyHeatmap';

// ── Section header ────────────────────────────────────────────────────────────

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

// ── Metric pill row ───────────────────────────────────────────────────────────

function MetricRow({
  items,
}: {
  items: Array<{ label: string; value: string; delta?: string; positive?: boolean }>;
}) {
  return (
    <View style={styles.metricRow}>
      {items.map((item, i) => (
        <View key={i} style={styles.metricPill}>
          <Text style={styles.metricValue}>{item.value}</Text>
          {item.delta ? (
            <Text style={[styles.metricDelta, { color: item.positive ? Colors.success : Colors.error }]}>
              {item.delta}
            </Text>
          ) : null}
          <Text style={styles.metricLabel}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

// ── Insight card ──────────────────────────────────────────────────────────────

function InsightCard({ insight }: { insight: Insight }) {
  const borderColor =
    insight.sentiment === 'warning'
      ? Colors.warning
      : insight.sentiment === 'positive'
      ? Colors.success
      : Colors.border;
  const bgColor =
    insight.sentiment === 'warning'
      ? Colors.warningLight
      : insight.sentiment === 'positive'
      ? Colors.successLight
      : Colors.surface;

  return (
    <View style={[styles.insightCard, { borderLeftColor: borderColor, backgroundColor: bgColor }]}>
      <View style={styles.insightTop}>
        <Text style={styles.insightIcon}>{insight.icon}</Text>
        <Text style={styles.insightTitle}>{insight.title}</Text>
      </View>
      <Text style={styles.insightBody}>{insight.body}</Text>
    </View>
  );
}

// ── Time of day row ───────────────────────────────────────────────────────────

function TimeOfDayBars({ buckets }: { buckets: ReturnType<typeof computeAnalytics>['timeOfDayBuckets'] }) {
  const maxWpm = Math.max(...buckets.map(b => b.avgWpm), 1);

  return (
    <View style={styles.todContainer}>
      {buckets.map(b => {
        const barPct = b.sessionCount > 0 ? b.avgWpm / maxWpm : 0;
        return (
          <View key={b.label} style={styles.todItem}>
            <View style={styles.todBarBg}>
              <View style={[styles.todBarFill, { flex: barPct, backgroundColor: barPct === 1 ? Colors.accent : Colors.border }]} />
              <View style={{ flex: 1 - barPct }} />
            </View>
            <Text style={styles.todLabel}>{b.label.slice(0, 3)}</Text>
            <Text style={styles.todWpm}>
              {b.sessionCount > 0 ? `${b.avgWpm}` : '—'}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>📊</Text>
      <Text style={styles.emptyTitle}>No data yet</Text>
      <Text style={styles.emptyBody}>
        Complete a few reading sessions and your performance analytics will appear here.
      </Text>
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function AnalyticsScreen() {
  const { sessions, isLoading } = useProgressStore();

  const metrics = useMemo(() => computeAnalytics(sessions), [sessions]);
  const insights = useMemo(() => generateInsights(sessions, metrics), [sessions, metrics]);

  if (isLoading && sessions.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          <Text style={styles.screenTitle}>Analytics</Text>
        </View>
        <AnalyticsSkeleton />
      </SafeAreaView>
    );
  }

  if (sessions.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          <Text style={styles.screenTitle}>Analytics</Text>
        </View>
        <EmptyState />
      </SafeAreaView>
    );
  }

  const weeklySign = metrics.weeklyImprovement > 0 ? '+' : '';
  const trendEmoji =
    metrics.speedTrend === 'improving' ? '↑' : metrics.speedTrend === 'declining' ? '↓' : '→';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.screenTitle}>Analytics</Text>
        <Text style={styles.sessionCount}>{sessions.length} sessions</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Key metrics ───────────────────────────── */}
        <MetricRow
          items={[
            {
              label: 'Week change',
              value: `${weeklySign}${metrics.weeklyImprovement}%`,
              positive: metrics.weeklyImprovement >= 0,
              delta: metrics.weeklyImprovement !== 0 ? `vs last week` : undefined,
            },
            {
              label: 'Consistency',
              value: `${metrics.consistencyScore}%`,
            },
            {
              label: 'Peak WPM',
              value: `${metrics.peakWpm}`,
            },
            {
              label: 'Speed trend',
              value: trendEmoji,
            },
          ]}
        />

        {/* ── WPM trend chart ────────────────────────── */}
        <View style={styles.card}>
          <SectionHeader
            title="WPM over time"
            subtitle={`Weekly averages · ${metrics.weeklyStats.length} weeks`}
          />
          <WpmLineChart weeklyStats={metrics.weeklyStats} peakWpm={metrics.peakWpm} height={180} />
        </View>

        {/* ── Comprehension chart ────────────────────── */}
        <View style={styles.card}>
          <SectionHeader
            title="Comprehension by week"
            subtitle="Target: 75% · colour indicates performance"
          />
          <ComprehensionBarChart weeklyStats={metrics.weeklyStats} height={160} />
        </View>

        {/* ── Activity heatmap ───────────────────────── */}
        <View style={styles.card}>
          <SectionHeader
            title="Reading activity"
            subtitle="Last 10 weeks · colour intensity = speed"
          />
          <ConsistencyHeatmap
            dailyActivity={metrics.dailyActivity}
            consistencyScore={metrics.consistencyScore}
          />
        </View>

        {/* ── Time of day ────────────────────────────── */}
        {metrics.timeOfDayBuckets.some(b => b.sessionCount > 0) && (
          <View style={styles.card}>
            <SectionHeader
              title="Performance by time of day"
              subtitle={
                metrics.bestTimeOfDay
                  ? `Best window: ${metrics.bestTimeOfDay.label} (${metrics.bestTimeOfDay.avgWpm} wpm avg)`
                  : 'Average WPM per window'
              }
            />
            <TimeOfDayBars buckets={metrics.timeOfDayBuckets} />
          </View>
        )}

        {/* ── Best category / difficulty ─────────────── */}
        <View style={styles.rowCards}>
          {metrics.bestCategory && (
            <View style={[styles.card, styles.halfCard]}>
              <Text style={styles.miniCardLabel}>Best category</Text>
              <Text style={styles.miniCardValue}>{metrics.bestCategory}</Text>
            </View>
          )}
          {metrics.bestDifficulty && (
            <View style={[styles.card, styles.halfCard]}>
              <Text style={styles.miniCardLabel}>Sweet spot</Text>
              <Text style={styles.miniCardValue}>{metrics.bestDifficulty}</Text>
            </View>
          )}
        </View>

        {/* ── Insights ───────────────────────────────── */}
        {insights.length > 0 && (
          <View style={styles.section}>
            <SectionHeader
              title="Insights"
              subtitle={`${insights.length} observation${insights.length !== 1 ? 's' : ''} based on your sessions`}
            />
            {insights.map(insight => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
          </View>
        )}

        <View style={{ height: Spacing['3xl'] }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing['2xl'],
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  screenTitle: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text,
    letterSpacing: Typography.letterSpacing.tight,
  },
  sessionCount: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textTertiary,
  },

  scroll: { padding: Spacing['2xl'], gap: Spacing.base },

  // Metric pills
  metricRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  metricPill: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 2,
    ...Shadows.sm,
  },
  metricValue: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text,
  },
  metricDelta: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.medium,
  },
  metricLabel: {
    fontSize: 10,
    color: Colors.textTertiary,
    textAlign: 'center',
  },

  // Cards
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.base,
    gap: Spacing.md,
    ...Shadows.sm,
  },

  rowCards: { flexDirection: 'row', gap: Spacing.sm },
  halfCard: { flex: 1, alignItems: 'center', gap: Spacing.xs },
  miniCardLabel: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary, textTransform: 'uppercase', letterSpacing: Typography.letterSpacing.wider },
  miniCardValue: { fontSize: Typography.fontSizes.md, fontWeight: Typography.fontWeights.semibold, color: Colors.text, textTransform: 'capitalize' },

  // Section
  section: { gap: Spacing.sm },
  sectionHeader: { gap: 2 },
  sectionTitle: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.text,
  },
  sectionSubtitle: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.textTertiary,
  },

  // Insights
  insightCard: {
    borderLeftWidth: 3,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  insightTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  insightIcon: { fontSize: 18 },
  insightTitle: {
    flex: 1,
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.text,
  },
  insightBody: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textSecondary,
    lineHeight: Typography.fontSizes.sm * 1.6,
    paddingLeft: 18 + Spacing.sm,
  },

  // Time of day
  todContainer: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-end' },
  todItem: { flex: 1, alignItems: 'center', gap: Spacing.xs },
  todBarBg: {
    width: '100%',
    height: 60,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSecondary,
    overflow: 'hidden',
    flexDirection: 'column-reverse',
  },
  todBarFill: { borderRadius: Radii.sm },
  todLabel: { fontSize: 10, color: Colors.textTertiary, fontWeight: Typography.fontWeights.medium },
  todWpm: { fontSize: Typography.fontSizes.xs, color: Colors.text, fontWeight: Typography.fontWeights.semibold },

  // Empty
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing['3xl'], gap: Spacing.base },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: Typography.fontSizes.lg, fontWeight: Typography.fontWeights.bold, color: Colors.text },
  emptyBody: { fontSize: Typography.fontSizes.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: Typography.fontSizes.sm * 1.6 },
});
