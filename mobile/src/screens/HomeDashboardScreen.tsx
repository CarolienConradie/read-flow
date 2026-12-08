import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { impactMedium } from '../utils/haptics';
import { MainTabParamList } from '../types';
import { Colors, Typography, Spacing, Radii, Shadows } from '../constants/theme';
import { useAuthStore, useProgressStore, useReviewStore } from '../store';
import { useGoalStore } from '../store/goalStore';
import { Card, StatCard, WpmChart } from '../components/common';
import DailyGoalRing from '../components/common/DailyGoalRing';
import { HomeSkeleton } from '../components/common/SkeletonLoader';
import { WPM_BENCHMARKS } from '../constants';
import { computeAnalytics } from '../utils/analytics';
import { getMotivationalMessage, getStreakMilestoneMessage, timeGreeting } from '../utils/motivationalMessages';
import { recommendDifficulty } from '../utils/adaptiveDifficulty';
import { isDue, withinLastDays, daysElapsedAtLeast } from '../utils/dates';
import { generateWeeklyReview, AI_FEATURES_ENABLED } from '../services/aiService';
import { AI_OFF_IN_DEMO_MESSAGE } from '../config/appMode';
import ReviewSession from './ReviewSession';
import { logger } from '../utils/logger';

type Nav = BottomTabNavigationProp<MainTabParamList>;

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: Colors.difficulty.beginner,
  intermediate: Colors.accent,
  advanced: Colors.difficulty.intermediate,
};

function WpmLabel({ wpm }: { wpm: number }) {
  if (wpm === 0) return null;
  const labels = [
    { min: WPM_BENCHMARKS.speed_reader, text: 'Speed reader',  color: Colors.streak },
    { min: WPM_BENCHMARKS.fast,         text: 'Fast reader',   color: Colors.success },
    { min: WPM_BENCHMARKS.average,      text: 'Above average', color: Colors.accent },
    { min: WPM_BENCHMARKS.slow,         text: 'Average',       color: Colors.textSecondary },
    { min: 0,                           text: 'Building speed', color: Colors.textTertiary },
  ];
  const { text, color } = labels.find(l => wpm >= l.min)!;
  return <Text style={[styles.wpmLabel, { color }]}>{text}</Text>;
}

export default function HomeDashboardScreen() {
  const navigation = useNavigation<Nav>();
  const { user } = useAuthStore();
  const { stats, sessions, loadProgress, isLoading } = useProgressStore();
  const { goal, todaySessions, todayCompleted, loadGoal, getTodayProgress } = useGoalStore();
  const reviewItems = useReviewStore((s) => s.items);
  const loadReviews = useReviewStore((s) => s.loadReviews);
  const lastWeeklyReviewAt = useReviewStore((s) => s.lastWeeklyReviewAt);
  const [reviewing, setReviewing] = useState(false);
  const [reviewMode, setReviewMode] = useState<'due' | 'weekly'>('due');
  const [aiReview, setAiReview] = useState<{ title: string; summary: string; strengths: string[]; recommendations: string[]; tip: string } | null>(null);
  const [aiReviewLoading, setAiReviewLoading] = useState(false);
  const [aiReviewDismissed, setAiReviewDismissed] = useState(false);

  const dueCount = useMemo(
    () => Object.values(reviewItems).filter((it) => isDue(it.due)).length,
    [reviewItems],
  );
  const weeklyCount = useMemo(
    () => Object.values(reviewItems).filter((it) => withinLastDays(it.createdAt, 7)).length,
    [reviewItems],
  );
  // Offer a weekly consolidation when there's a meaningful batch from the week
  // and it's been at least a week since the last one.
  const showWeekly = weeklyCount >= 5 && daysElapsedAtLeast(lastWeeklyReviewAt, 7);

  const openReview = (mode: 'due' | 'weekly') => {
    setReviewMode(mode);
    setReviewing(true);
  };

  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    const init = async () => {
      if (user?.id) await loadProgress(user.id);
      await loadGoal();
      if (user?.id) await loadReviews(user.id);
    };
    init();
  }, [user?.id, loadProgress, loadGoal, loadReviews]);

  // Re-load goal counts each time the Home tab gains focus so the ring
  // always reflects sessions completed in the current day (including any
  // just finished in the Session tab).
  useFocusEffect(
    React.useCallback(() => {
      loadGoal();
      if (user?.id) loadReviews(user.id);
    }, [user?.id, loadGoal, loadReviews])
  );

  useEffect(() => {
    if (!isLoading) {
      Animated.parallel([
        Animated.timing(fadeAnim,  { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 9, useNativeDriver: true }),
      ]).start();
    }
  }, [isLoading, fadeAnim, slideAnim]);

  const metrics        = useMemo(() => computeAnalytics(sessions), [sessions]);
  const message        = useMemo(() => getMotivationalMessage({
    stats,
    metrics: sessions.length >= 3 ? metrics : null,
    todaySessions,
    goalCompleted: todayCompleted,
    isFirstEver: stats.totalSessions === 0,
  }), [stats, metrics, todaySessions, todayCompleted, sessions.length]);
  const recommendation = useMemo(() => recommendDifficulty(sessions), [sessions]);
  const milestoneMsg   = useMemo(() => getStreakMilestoneMessage(stats.streak), [stats.streak]);

  const handleStartSession = async () => {
    try { await impactMedium(); } catch {}
    navigation.navigate('Session');
  };

  const handleAiReview = useCallback(async () => {
    setAiReviewLoading(true);
    try {
      const review = await generateWeeklyReview();
      setAiReview(review);
    } catch (err) {
      logger.error('[ai] generateWeeklyReview failed', err);
      Alert.alert('Weekly review unavailable', 'Could not generate your review right now. Try again later.');
    } finally {
      setAiReviewLoading(false);
    }
  }, []);

  if (reviewing) {
    return <ReviewSession mode={reviewMode} onClose={() => setReviewing(false)} />;
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <HomeSkeleton />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Animated.ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
      >
        {/* ── Header ──────────────────────────────── */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>{timeGreeting()},</Text>
            <Text style={styles.name}>{user?.name ?? 'Reader'}</Text>
          </View>
          <View style={styles.headerRight}>
            {stats.streak > 0 && (
              <View style={styles.streakBadge}>
                <Text style={styles.streakFlame}>🔥</Text>
                <Text style={styles.streakCount}>{stats.streak}</Text>
              </View>
            )}
            <DailyGoalRing
              progress={getTodayProgress()}
              completed={todayCompleted}
              todaySessions={todaySessions}
              targetSessions={goal.targetSessions}
              size={72}
            />
          </View>
        </View>

        {/* ── Streak milestone ──────────────────── */}
        {milestoneMsg && (
          <View style={styles.milestoneBanner}>
            <Text style={styles.milestoneText}>🎉 {milestoneMsg}</Text>
          </View>
        )}

        {/* ── Motivational CTA ──────────────────── */}
        <TouchableOpacity style={styles.ctaCard} onPress={handleStartSession} activeOpacity={0.88} testID="start-session-cta">
          <View style={styles.ctaContent}>
            <Text style={styles.ctaHeadline}>{message.headline}</Text>
            <Text style={styles.ctaSub}>{message.sub}</Text>
          </View>
          <View style={styles.ctaArrow}>
            <Text style={styles.ctaArrowText}>→</Text>
          </View>
        </TouchableOpacity>

        {/* ── Review due ────────────────────────── */}
        {dueCount > 0 && (
          <TouchableOpacity style={styles.reviewCard} onPress={() => openReview('due')} activeOpacity={0.85}>
            <View style={styles.reviewIcon}>
              <Text style={styles.reviewIconText}>🧠</Text>
            </View>
            <View style={styles.reviewBody}>
              <Text style={styles.reviewTitle}>{dueCount} {dueCount === 1 ? 'card' : 'cards'} due for review</Text>
              <Text style={styles.reviewSub}>Lock in what you've read — a quick memory check.</Text>
            </View>
            <Text style={styles.reviewArrow}>→</Text>
          </TouchableOpacity>
        )}

        {dueCount === 0 && showWeekly && (
          <TouchableOpacity style={styles.reviewCard} onPress={() => openReview('weekly')} activeOpacity={0.85}>
            <View style={styles.reviewIcon}>
              <Text style={styles.reviewIconText}>📅</Text>
            </View>
            <View style={styles.reviewBody}>
              <Text style={styles.reviewTitle}>Weekly review</Text>
              <Text style={styles.reviewSub}>Revisit this week's {weeklyCount} ideas in one pass.</Text>
            </View>
            <Text style={styles.reviewArrow}>→</Text>
          </TouchableOpacity>
        )}

        {/* ── AI Weekly Review ── */}
        {!aiReview && !aiReviewDismissed && stats.totalSessions >= 3 && (
          <TouchableOpacity
            style={styles.aiReviewCard}
            onPress={handleAiReview}
            disabled={aiReviewLoading || !AI_FEATURES_ENABLED}
            activeOpacity={0.85}
          >
            {aiReviewLoading ? (
              <View style={styles.aiReviewLoading}>
                <ActivityIndicator size="small" color={Colors.accent} />
                <Text style={styles.aiReviewLoadingText}>  Generating your weekly review…</Text>
              </View>
            ) : (
              <>
                <View style={styles.aiReviewHeader}>
                  <Text style={styles.aiReviewIcon}>📊</Text>
                  <Text style={styles.aiReviewTitle}>AI Weekly Review</Text>
                </View>
                <Text style={styles.aiReviewSub}>
                  {AI_FEATURES_ENABLED
                    ? "Get a personalised analysis of your week's reading with AI-powered insights."
                    : AI_OFF_IN_DEMO_MESSAGE}
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {aiReview && (
          <View style={styles.aiReviewResult}>
            <View style={styles.aiReviewResultHeader}>
              <Text style={styles.aiReviewResultTitle}>{aiReview.title}</Text>
              <TouchableOpacity onPress={() => setAiReviewDismissed(true)}>
                <Text style={styles.aiReviewDismiss}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.aiReviewResultSummary}>{aiReview.summary}</Text>
            {aiReview.strengths.length > 0 && (
              <View style={styles.aiReviewSection}>
                <Text style={styles.aiReviewSectionTitle}>Strengths</Text>
                {aiReview.strengths.map((s, i) => (
                  <Text key={i} style={styles.aiReviewBullet}>✓ {s}</Text>
                ))}
              </View>
            )}
            {aiReview.recommendations.length > 0 && (
              <View style={styles.aiReviewSection}>
                <Text style={styles.aiReviewSectionTitle}>Focus Areas</Text>
                {aiReview.recommendations.map((r, i) => (
                  <Text key={i} style={styles.aiReviewBullet}>→ {r}</Text>
                ))}
              </View>
            )}
            <View style={styles.aiReviewTip}>
              <Text style={styles.aiReviewTipText}>💡 {aiReview.tip}</Text>
            </View>
          </View>
        )}

        {/* ── Adaptive recommendation ───────────── */}
        {recommendation && (
          <TouchableOpacity
            style={[styles.recommendCard, { borderLeftColor: DIFFICULTY_COLORS[recommendation.level] }]}
            onPress={handleStartSession}
            activeOpacity={0.85}
          >
            <View style={styles.recommendTop}>
              <View style={[styles.diffPill, { backgroundColor: DIFFICULTY_COLORS[recommendation.level] + '22' }]}>
                <Text style={[styles.diffPillText, { color: DIFFICULTY_COLORS[recommendation.level] }]}>
                  {recommendation.level}
                </Text>
              </View>
              <Text style={styles.recommendBadge}>
                {recommendation.confidence === 'high' ? '● Recommended' : '○ Suggested'}
              </Text>
            </View>
            <Text style={styles.recommendReason}>{recommendation.reason}</Text>
          </TouchableOpacity>
        )}

        {/* ── Stats ─────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatCard
            label="Effective Speed"
            value={stats.averageEffectiveWpm || '—'}
            unit={stats.averageEffectiveWpm ? 'wpm' : undefined}
            accentColor={Colors.accent}
          />
          <StatCard
            label="Comprehension"
            value={stats.averageComprehension || '—'}
            unit={stats.averageComprehension ? '%' : undefined}
          />
        </View>

        {stats.averageWpm > 0 && (
          <View style={styles.wpmMeta}>
            <WpmLabel wpm={stats.averageWpm} />
            {metrics.weeklyImprovement !== 0 && (
              <Text style={[
                styles.weeklyDelta,
                { color: metrics.weeklyImprovement > 0 ? Colors.success : Colors.error },
              ]}>
                {metrics.weeklyImprovement > 0 ? '+' : ''}{metrics.weeklyImprovement}% this week
              </Text>
            )}
          </View>
        )}

        <View style={styles.statsRow}>
          <StatCard label="Sessions" value={stats.totalSessions || '—'} />
          <StatCard
            label="Best WPM"
            value={stats.bestWpm || '—'}
            unit={stats.bestWpm ? 'wpm' : undefined}
            accentColor={Colors.success}
          />
        </View>

        {/* ── Chart ─────────────────────────────── */}
        <Card style={styles.chartCard}>
          <Text style={styles.sectionTitle}>Speed Progress</Text>
          <WpmChart sessions={sessions} />
        </Card>

        {/* ── Recent sessions ───────────────────── */}
        {sessions.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Recent Sessions</Text>
                {sessions.length > 5 && (
                <TouchableOpacity onPress={() => navigation.navigate('Analytics')} testID="see-all-link">
                  <Text style={styles.seeAll}>See all →</Text>
                </TouchableOpacity>
              )}
            </View>
            {sessions.slice(0, 5).map((session, i) => (
              <Card key={session.id} style={styles.sessionRow} padded={false}>
                <View style={styles.sessionContent}>
                  <View style={[
                    styles.sessionRank,
                    i === 0 && session.wpm === stats.bestWpm ? styles.sessionRankBest : null,
                  ]}>
                    <Text style={styles.sessionRankText}>
                      {i === 0 && session.wpm === stats.bestWpm ? '🏆' : `${i + 1}`}
                    </Text>
                  </View>
                  <View style={styles.sessionInfo}>
                    <Text style={styles.sessionWpm}>{session.wpm} wpm</Text>
                    <Text style={styles.sessionDate}>
                      {new Date(session.createdAt).toLocaleDateString('en-US', {
                        weekday: 'short', month: 'short', day: 'numeric',
                      })}
                    </Text>
                  </View>
                  <View style={styles.sessionRight}>
                    <View style={[
                      styles.gradeChip,
                      { backgroundColor: session.grade === 'S' || session.grade === 'A'
                          ? Colors.successLight : Colors.surfaceSecondary },
                    ]}>
                      <Text style={[
                        styles.gradeChipText,
                        { color: session.grade === 'S' || session.grade === 'A'
                            ? Colors.success : Colors.textSecondary },
                      ]}>
                        {session.grade ?? '—'}
                      </Text>
                    </View>
                    <Text style={styles.sessionComp}>{session.comprehensionScore}%</Text>
                  </View>
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>📖</Text>
            <Text style={styles.emptyTitle}>Start your first session</Text>
            <Text style={styles.emptyBody}>
              Your stats, charts, and insights appear here after your first reading session.
            </Text>
          </Card>
        )}

        <View style={{ height: Spacing['2xl'] }} />
      </Animated.ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: {
    paddingHorizontal: Spacing['2xl'],
    paddingTop: Spacing.xl,
    paddingBottom: Spacing['4xl'],
    gap: Spacing.base,
  },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerLeft: { flex: 1 },
  headerRight: { alignItems: 'center', gap: Spacing.sm },
  greeting: { fontSize: Typography.fontSizes.sm, color: Colors.textSecondary, fontWeight: Typography.fontWeights.medium },
  name: { fontSize: Typography.fontSizes['2xl'], fontWeight: Typography.fontWeights.bold, color: Colors.text, letterSpacing: Typography.letterSpacing.tight },
  streakBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.streakLight, borderRadius: Radii.full,
    paddingHorizontal: Spacing.sm, paddingVertical: 3, gap: 3,
  },
  streakFlame: { fontSize: 13 },
  streakCount: { fontSize: Typography.fontSizes.sm, fontWeight: Typography.fontWeights.bold, color: Colors.streak },

  milestoneBanner: {
    backgroundColor: Colors.streakLight, borderRadius: Radii.md,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    borderLeftWidth: 3, borderLeftColor: Colors.streak,
  },
  milestoneText: { fontSize: Typography.fontSizes.sm, color: Colors.text, fontWeight: Typography.fontWeights.medium },

  ctaCard: {
    backgroundColor: Colors.primary, borderRadius: Radii.xl,
    padding: Spacing.xl, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between', ...Shadows.md,
  },
  ctaContent: { flex: 1, gap: 4 },
  ctaHeadline: { fontSize: Typography.fontSizes.lg, fontWeight: Typography.fontWeights.bold, color: Colors.textInverse, letterSpacing: Typography.letterSpacing.tight },
  ctaSub: { fontSize: Typography.fontSizes.sm, color: 'rgba(255,255,255,0.65)', lineHeight: Typography.fontSizes.sm * 1.5 },
  ctaArrow: {
    width: 40, height: 40, backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: Radii.full, alignItems: 'center', justifyContent: 'center', marginLeft: Spacing.md,
  },
  ctaArrowText: { fontSize: Typography.fontSizes.lg, color: Colors.textInverse },

  reviewCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.accentLight, borderRadius: Radii.xl,
    padding: Spacing.lg, borderWidth: 1, borderColor: Colors.accent + '40',
  },
  reviewIcon: {
    width: 40, height: 40, borderRadius: Radii.full,
    backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center',
  },
  reviewIconText: { fontSize: 20 },
  reviewBody: { flex: 1, gap: 2 },
  reviewTitle: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.semibold, color: Colors.accentDark },
  reviewSub: { fontSize: Typography.fontSizes.sm, color: Colors.textSecondary },
  reviewArrow: { fontSize: Typography.fontSizes.lg, color: Colors.accent },

  recommendCard: {
    backgroundColor: Colors.surface, borderRadius: Radii.md,
    padding: Spacing.md, borderLeftWidth: 3, gap: Spacing.xs, ...Shadows.sm,
  },
  recommendTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  diffPill: { paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radii.full },
  diffPillText: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.semibold, textTransform: 'capitalize' },
  recommendBadge: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary, fontWeight: Typography.fontWeights.medium },
  recommendReason: { fontSize: Typography.fontSizes.sm, color: Colors.textSecondary, lineHeight: Typography.fontSizes.sm * 1.55 },

  statsRow: { flexDirection: 'row', gap: Spacing.sm },
  wpmMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: -Spacing.xs, paddingHorizontal: Spacing.xs },
  wpmLabel: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.medium },
  weeklyDelta: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.medium },

  chartCard: { gap: Spacing.md },

  section: { gap: Spacing.sm },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.semibold, color: Colors.text },
  seeAll: { fontSize: Typography.fontSizes.xs, color: Colors.accent, fontWeight: Typography.fontWeights.medium },

  sessionRow: { overflow: 'hidden' },
  sessionContent: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, gap: Spacing.md },
  sessionRank: { width: 32, height: 32, borderRadius: Radii.full, backgroundColor: Colors.surfaceSecondary, alignItems: 'center', justifyContent: 'center' },
  sessionRankBest: { backgroundColor: Colors.streakLight },
  sessionRankText: { fontSize: Typography.fontSizes.sm, fontWeight: Typography.fontWeights.medium, color: Colors.textSecondary },
  sessionInfo: { flex: 1 },
  sessionWpm: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.semibold, color: Colors.text },
  sessionDate: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary, marginTop: 2 },
  sessionRight: { alignItems: 'flex-end', gap: 4 },
  gradeChip: { paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: Radii.sm },
  gradeChipText: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.bold },
  sessionComp: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },

  emptyCard: { alignItems: 'center', paddingVertical: Spacing['3xl'], gap: Spacing.sm },
  emptyIcon: { fontSize: 40 },
  emptyTitle: { fontSize: Typography.fontSizes.md, fontWeight: Typography.fontWeights.semibold, color: Colors.text },
  emptyBody: { fontSize: Typography.fontSizes.base, color: Colors.textSecondary, textAlign: 'center', maxWidth: 280, lineHeight: Typography.fontSizes.base * 1.6 },

  aiReviewCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    borderWidth: 1.5,
    borderColor: Colors.accent + '40',
    borderStyle: 'dashed',
    gap: Spacing.sm,
  },
  aiReviewLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
  },
  aiReviewLoadingText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textSecondary,
  },
  aiReviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  aiReviewIcon: { fontSize: 20 },
  aiReviewTitle: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.accentDark,
  },
  aiReviewSub: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textSecondary,
    lineHeight: Typography.fontSizes.sm * 1.55,
  },
  aiReviewResult: {
    backgroundColor: Colors.accentLight,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.accent + '40',
    gap: Spacing.md,
  },
  aiReviewResultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  aiReviewResultTitle: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.accentDark,
    flex: 1,
  },
  aiReviewDismiss: {
    fontSize: Typography.fontSizes.lg,
    color: Colors.textTertiary,
    paddingLeft: Spacing.sm,
  },
  aiReviewResultSummary: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text,
    lineHeight: Typography.fontSizes.sm * 1.65,
  },
  aiReviewSection: { gap: Spacing.xs },
  aiReviewSectionTitle: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: 2,
  },
  aiReviewBullet: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text,
    lineHeight: Typography.fontSizes.sm * 1.55,
    paddingLeft: Spacing.xs,
  },
  aiReviewTip: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  aiReviewTipText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text,
    lineHeight: Typography.fontSizes.sm * 1.6,
  },
});
