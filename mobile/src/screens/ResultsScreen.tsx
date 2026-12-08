import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { impactLight, notifySuccess, notifyWarning } from '../utils/haptics';
import { SessionStackParamList } from '../types';
import { Colors, Typography, Spacing, Radii, Shadows } from '../constants/theme';
import { useAuthStore, useProgressStore, useSessionStore, useReviewStore } from '../store';
import { useGoalStore } from '../store/goalStore';
import {
  getWpmFeedback,
  getComprehensionFeedback,
  getDifficultyBonus,
  getGradeColor,
  formatTime,
  getSkimMessage,
} from '../utils/scoring';
import { getSessionCompletionMessage } from '../utils/motivationalMessages';
import { WPM_BENCHMARKS } from '../constants';
import { logger } from '../utils/logger';

type Nav = NativeStackNavigationProp<SessionStackParamList>;
type Route = RouteProp<SessionStackParamList, 'Results'>;

function GradeCircle({ grade, color }: { grade: string; color: string }) {
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [scaleAnim, opacityAnim]);

  return (
    <Animated.View style={[
      styles.gradeCircle,
      { borderColor: color, opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
    ]}>
      <Text style={[styles.gradeText, { color }]}>{grade}</Text>
    </Animated.View>
  );
}

function MetricRow({ label, value, sub, valueColor }: { label: string; value: string; sub?: string; valueColor?: string }) {
  return (
    <View style={styles.metricRow}>
      <Text style={styles.metricLabel}>{label}</Text>
      <View style={styles.metricRight}>
        <Text style={[styles.metricValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
        {sub ? <Text style={styles.metricSub}>{sub}</Text> : null}
      </View>
    </View>
  );
}

export default function ResultsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { result, passageTitle } = route.params;
  const { user } = useAuthStore();
  const { saveSession, stats } = useProgressStore();
  const { currentPassage, currentQuestions, resetSession } = useSessionStore();
  const { recordSession } = useGoalStore();
  const { enqueuePassage } = useReviewStore();

  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(28)).current;

  const isSkim         = result.validity === 'too_fast';
  const gradeColor     = getGradeColor(result.grade);
  const isPersonalBest = !isSkim && result.wpm > stats.bestWpm && stats.totalSessions > 0;
  const completionMsg  = getSessionCompletionMessage(result.wpm, result.comprehensionScore, isPersonalBest);

  useEffect(() => {
    // Save + haptic feedback
    const init = async () => {
      // A skim is not a real read: don't save it, don't credit the daily goal.
      // Genuine reads (including honest low-comprehension ones) are saved normally.
      if (!isSkim) {
        try {
          if (user && currentPassage) {
            await saveSession(result, currentPassage.id, user.id);
          }
        } catch (err) {
          // In-memory stats survive, but the session is not persisted — on the
          // next launch it is simply gone. Worth knowing about.
          logger.error('[results] saveSession failed — session not persisted', err);
        }

        try {
          await recordSession();
        } catch (err) {
          logger.warn('[results] recordSession failed — daily goal not credited', err);
        }

        // Turn this passage's questions into spaced-repetition review cards.
        try {
          if (user && currentPassage) {
            await enqueuePassage(currentPassage.id, currentPassage.title, currentQuestions, user.id);
          }
        } catch (err) {
          logger.warn('[results] enqueuePassage failed — no review cards for this passage', err);
        }
      }

      // Haptics
      try {
        const haptic = isSkim
          ? notifyWarning()
          : result.grade === 'S' || result.grade === 'A'
            ? notifySuccess()
            : impactLight();
        await haptic;
      } catch {}
    };
    init();

    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
    // Mount-only: submit the session exactly once. Adding deps would risk
    // re-submitting on rerender. Refs read via closure are all captured at mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goAgain = async () => {
    try { await impactLight(); } catch {}
    resetSession();
    navigation.navigate('SessionSetup');
  };

  const goHome = () => {
    resetSession();
    navigation.getParent()?.navigate('Home' as never);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

          {/* ── Hero ──────────────────────────────── */}
          {isSkim ? (
            <View style={styles.hero}>
              <View style={styles.skimCircle}>
                <Text style={styles.skimIcon}>👀</Text>
              </View>
              <Text style={styles.heroTitle}>That was a skim</Text>
              <Text style={styles.passageName}>{passageTitle}</Text>
              <Text style={styles.completionMsg}>
                {getSkimMessage(result.passageWordCount, result.timeTaken)}
              </Text>
            </View>
          ) : (
            <View style={styles.hero}>
              <GradeCircle grade={result.grade} color={gradeColor} />
              <Text style={styles.heroTitle}>Session Complete</Text>
              <Text style={styles.passageName}>{passageTitle}</Text>

              {isPersonalBest && (
                <View style={styles.pbBadge}>
                  <Text style={styles.pbText}>🏆 New Personal Best</Text>
                </View>
              )}

              <Text style={styles.completionMsg}>{completionMsg}</Text>
            </View>
          )}

          {!isSkim && (
          <>
          {/* ── Score cards ───────────────────────── */}
          <View style={styles.scoreRow}>
            <View style={[styles.scoreCard, { borderColor: Colors.accent }]}>
              <Text style={[styles.scoreValue, { color: Colors.accent }]}>{result.effectiveWpm}</Text>
              <Text style={styles.scoreUnit}>eff. wpm</Text>
              <Text style={styles.scoreLabel}>Effective Speed</Text>
              <Text style={styles.scoreDelta}>{result.wpm} raw · {result.comprehensionScore}%</Text>
            </View>
            <View style={[styles.scoreCard, { borderColor: Colors.success }]}>
              <Text style={[styles.scoreValue, { color: Colors.success }]}>{result.comprehensionScore}%</Text>
              <Text style={styles.scoreLabel}>Comprehension</Text>
            </View>
            <View style={[styles.scoreCard, { borderColor: gradeColor }]}>
              <Text style={[styles.scoreValue, { color: gradeColor }]}>{result.adjustedScore}</Text>
              <Text style={styles.scoreLabel}>Score</Text>
              <Text style={[styles.scoreDelta, { color: gradeColor }]}>
                {getDifficultyBonus(result.difficultyLevel)}
              </Text>
            </View>
          </View>

          {/* ── Breakdown ─────────────────────────── */}
          <View style={styles.breakdownCard}>
            <Text style={styles.breakdownTitle}>Breakdown</Text>
            <MetricRow label="Time taken" value={formatTime(result.timeTaken)} />
            <View style={styles.divider} />
            <MetricRow
              label="Questions"
              value={`${result.correctAnswers} / ${result.totalQuestions}`}
              sub={`${result.comprehensionScore}% correct`}
            />
            <View style={styles.divider} />
            <MetricRow
              label="Difficulty"
              value={result.difficultyLevel}
              sub={getDifficultyBonus(result.difficultyLevel)}
            />
            <View style={styles.divider} />
            <MetricRow label="Words" value={`${result.passageWordCount}`} />
            <View style={styles.divider} />
            <MetricRow
              label="vs. average reader"
              value={result.wpm >= WPM_BENCHMARKS.average
                ? `+${result.wpm - WPM_BENCHMARKS.average} wpm`
                : `-${WPM_BENCHMARKS.average - result.wpm} wpm`}
              valueColor={result.wpm >= WPM_BENCHMARKS.average ? Colors.success : Colors.textSecondary}
              sub={`avg is ${WPM_BENCHMARKS.average} wpm`}
            />
          </View>

          {/* ── Analysis ──────────────────────────── */}
          <View style={styles.analysisCard}>
            <Text style={styles.analysisTitle}>Analysis</Text>
            <View style={styles.analysisSplit}>
              <View style={styles.analysisHalf}>
                <Text style={styles.analysisMetric}>Speed</Text>
                <Text style={styles.analysisText}>{getWpmFeedback(result.wpm, result.difficultyLevel)}</Text>
              </View>
              <View style={styles.analysisDivider} />
              <View style={styles.analysisHalf}>
                <Text style={styles.analysisMetric}>Retention</Text>
                <Text style={styles.analysisText}>{getComprehensionFeedback(result.comprehensionScore)}</Text>
              </View>
            </View>
          </View>

          </>
          )}

          {/* ── Actions ───────────────────────────── */}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.primaryBtn} onPress={goAgain} activeOpacity={0.85}>
              <Text style={styles.primaryBtnText}>{isSkim ? 'Read It Properly →' : 'Read Another →'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={goHome} activeOpacity={0.85} testID="back-to-dashboard">
              <Text style={styles.secondaryBtnText}>Back to Dashboard</Text>
            </TouchableOpacity>
          </View>

        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing['2xl'], paddingTop: Spacing['2xl'], paddingBottom: Spacing['5xl'] },
  content: { gap: Spacing.xl },

  // Hero
  hero: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.lg },
  gradeCircle: {
    width: 88, height: 88, borderRadius: Radii.full,
    borderWidth: 3, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xs,
  },
  skimCircle: {
    width: 88, height: 88, borderRadius: Radii.full,
    borderWidth: 3, borderColor: Colors.border, backgroundColor: Colors.surfaceSecondary,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xs,
  },
  skimIcon: { fontSize: 36 },
  gradeText: { fontSize: Typography.fontSizes['3xl'], fontWeight: Typography.fontWeights.bold },
  heroTitle: { fontSize: Typography.fontSizes['2xl'], fontWeight: Typography.fontWeights.bold, color: Colors.text, letterSpacing: Typography.letterSpacing.tight },
  passageName: { fontSize: Typography.fontSizes.base, color: Colors.textSecondary, textAlign: 'center', maxWidth: 280 },
  pbBadge: {
    backgroundColor: Colors.streakLight, paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs, borderRadius: Radii.full, marginTop: Spacing.xs,
  },
  pbText: { fontSize: Typography.fontSizes.sm, color: Colors.streak, fontWeight: Typography.fontWeights.semibold },
  completionMsg: {
    fontSize: Typography.fontSizes.sm, color: Colors.textSecondary,
    textAlign: 'center', maxWidth: 260, lineHeight: Typography.fontSizes.sm * 1.55, marginTop: Spacing.xs,
  },

  // Score cards
  scoreRow: { flexDirection: 'row', gap: Spacing.sm },
  scoreCard: {
    flex: 1, backgroundColor: Colors.surface, borderRadius: Radii.xl,
    borderWidth: 1.5, alignItems: 'center',
    paddingVertical: Spacing.lg, paddingHorizontal: Spacing.xs, gap: 2, ...Shadows.sm,
  },
  scoreValue: { fontSize: Typography.fontSizes['2xl'], fontWeight: Typography.fontWeights.bold },
  scoreUnit: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary, fontWeight: Typography.fontWeights.medium },
  scoreLabel: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary, textTransform: 'uppercase', letterSpacing: Typography.letterSpacing.wide, marginTop: 2 },
  scoreDelta: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.medium, textAlign: 'center' },

  // Breakdown
  breakdownCard: {
    backgroundColor: Colors.surface, borderRadius: Radii.lg,
    borderWidth: 1, borderColor: Colors.border, overflow: 'hidden',
  },
  breakdownTitle: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: Typography.letterSpacing.wider,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  metricRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md,
  },
  metricLabel: { fontSize: Typography.fontSizes.base, color: Colors.textSecondary },
  metricRight: { alignItems: 'flex-end', gap: 2 },
  metricValue: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.semibold, color: Colors.text, textTransform: 'capitalize' },
  metricSub: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },
  divider: { height: 1, backgroundColor: Colors.border, marginHorizontal: Spacing.base },

  // Analysis
  analysisCard: {
    backgroundColor: Colors.surface, borderRadius: Radii.lg,
    borderWidth: 1, borderColor: Colors.border, overflow: 'hidden',
  },
  analysisTitle: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: Typography.letterSpacing.wider,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  analysisSplit: { flexDirection: 'row' },
  analysisHalf: { flex: 1, padding: Spacing.base, gap: Spacing.xs },
  analysisDivider: { width: 1, backgroundColor: Colors.border, marginVertical: Spacing.base },
  analysisMetric: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.semibold, color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: Typography.letterSpacing.wide },
  analysisText: { fontSize: Typography.fontSizes.sm, color: Colors.text, lineHeight: Typography.fontSizes.sm * 1.55 },

  // Actions
  actions: { gap: Spacing.sm },
  primaryBtn: {
    backgroundColor: Colors.primary, paddingVertical: Spacing.base,
    borderRadius: Radii.md, alignItems: 'center',
  },
  primaryBtnText: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.semibold, color: Colors.textInverse },
  secondaryBtn: {
    backgroundColor: Colors.surfaceSecondary, borderWidth: 1, borderColor: Colors.border,
    paddingVertical: Spacing.base, borderRadius: Radii.md, alignItems: 'center',
  },
  secondaryBtnText: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.medium, color: Colors.text },
});
