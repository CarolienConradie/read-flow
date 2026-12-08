import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  StatusBar,
  Platform,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { logger } from '../utils/logger';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { impactLight, impactMedium, selection, notifySuccess } from '../utils/haptics';
import { SessionStackParamList } from '../types';
import { Colors, Typography, Spacing, Radii } from '../constants/theme';
import { useSessionStore } from '../store';
import { ProgressBar } from '../components/common';
import { useTimer } from '../hooks/useTimer';
import { useReducedMotion, durationFor } from '../hooks/useReducedMotion';
import {
  formatTimeClock,
  isSkimSpeed,
  buildSessionResult,
  canCompleteReading,
  readingProgress,
  hasReachedEnd,
} from '../utils/scoring';

type Nav = NativeStackNavigationProp<SessionStackParamList>;
type Route = RouteProp<SessionStackParamList, 'Reading'>;

const AUTO_SAVE_INTERVAL = 10;

// Font size presets
const FONT_SIZES = [15, 17, 19, 21] as const;
type FontSizeIndex = 0 | 1 | 2 | 3;

export default function ReadingScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { passage, questions: passedQuestions } = route.params;
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();

  const { startSession, endSession, pauseSession, resumeSession, autoSave, clearAutoSave, questionsByPassage } = useSessionStore();
  const { elapsed, isPaused, start, toggle, stop } = useTimer();

  const [scrollProgress, setScrollProgress]   = useState(0);
  const [showControls, setShowControls]         = useState(true);
  const [reachedEnd, setReachedEnd]             = useState(false);
  const [fontSizeIdx, setFontSizeIdx]           = useState<FontSizeIndex>(1);
  const [showFontPanel, setShowFontPanel]       = useState(false);

  const fadeAnim         = useRef(new Animated.Value(0)).current;
  const controlsOpacity  = useRef(new Animated.Value(1)).current;
  const fontPanelOpacity = useRef(new Animated.Value(0)).current;
  const hideTimer        = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAutoSave     = useRef(0);

  // ── Reading telemetry (Phase 1) ──
  const sessionStartedAt    = useRef(0);   // ms timestamp when the timer started
  const timeToFirstScrollMs = useRef(0);   // captured once, on the first real scroll
  const regressionsRef      = useRef(0);   // count of meaningful scroll-backs (re-reading)
  const lastProgressRef     = useRef(0);   // last scroll progress, to detect backward moves

  // ── Scroll geometry ──
  // Tracked from onLayout / onContentSizeChange as well as onScroll, because a
  // passage that fits the viewport is never scrolled and so emits no scroll
  // event at all (RF-02). Without these, the reader could never finish.
  const viewportHeight = useRef(0);
  const contentHeight  = useRef(0);
  const endReachedRef  = useRef(false);  // guards the one-shot celebration haptic

  // Fade in passage and start session
  useEffect(() => {
    let mounted = true;
    Animated.timing(fadeAnim, { toValue: 1, duration: durationFor(reducedMotion, 500), useNativeDriver: true }).start(() => {
      // Exiting during the fade already ran useTimer's unmount cleanup, so
      // starting the timer here would create an interval nothing ever clears —
      // it would tick for the life of the app, and setState on a dead component.
      if (!mounted) return;
      sessionStartedAt.current = Date.now();
      startSession();
      start();
    });
    return () => {
      mounted = false;
      fadeAnim.stopAnimation();
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
    // Mount-only: start the timer and session exactly once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-hide controls
  const scheduleHideControls = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (!isPaused) {
        Animated.timing(controlsOpacity, { toValue: 0, duration: durationFor(reducedMotion, 600), useNativeDriver: true }).start();
        setShowControls(false);
        setShowFontPanel(false);
      }
    }, 4000);
  }, [isPaused, controlsOpacity, reducedMotion]);

  useEffect(() => {
    scheduleHideControls();
    // Mount-only kickoff — timeout is cleared by pause / user interaction.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showControlsNow = useCallback(() => {
    Animated.timing(controlsOpacity, { toValue: 1, duration: durationFor(reducedMotion, 200), useNativeDriver: true }).start();
    setShowControls(true);
    scheduleHideControls();
  }, [scheduleHideControls, controlsOpacity, reducedMotion]);

  // Auto-save
  useEffect(() => {
    if (elapsed > 0 && elapsed - lastAutoSave.current >= AUTO_SAVE_INTERVAL) {
      lastAutoSave.current = elapsed;
      autoSave(elapsed, scrollProgress);
    }
    // Only the timer tick drives this — reading scrollProgress via closure is
    // intentional so a mid-interval scroll doesn't retrigger the save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed]);

  // Sync pause
  useEffect(() => {
    if (isPaused) {
      pauseSession();
      Animated.timing(controlsOpacity, { toValue: 1, duration: durationFor(reducedMotion, 200), useNativeDriver: true }).start();
      setShowControls(true);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    } else {
      resumeSession();
      scheduleHideControls();
    }
    // pauseSession/resumeSession/scheduleHideControls are stable refs;
    // effect intentionally runs only when isPaused flips.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused]);

  // Font panel animation
  useEffect(() => {
    Animated.timing(fontPanelOpacity, {
      toValue: showFontPanel ? 1 : 0,
      duration: durationFor(reducedMotion, 200),
      useNativeDriver: true,
    }).start();
  }, [showFontPanel, fontPanelOpacity, reducedMotion]);

  /** Record progress, and latch `reachedEnd` the first time it crosses. */
  const markProgress = useCallback((progress: number, celebrate: boolean) => {
    setScrollProgress(progress);
    if (!canCompleteReading(progress) || endReachedRef.current) return;
    endReachedRef.current = true;
    setReachedEnd(true);
    if (celebrate) {
      try { notifySuccess(); } catch (err) { logger.debug('haptics failed', err); }
    }
  }, []);

  /**
   * A passage that fits the viewport is already fully read. At offset 0 this is
   * only true for non-scrollable content; scrollable content stays at 0 and is
   * driven by onScroll instead.
   */
  const recheckFit = useCallback(() => {
    if (!hasReachedEnd(contentHeight.current, viewportHeight.current, 0)) return;
    markProgress(1, false); // no scrolling happened, so no celebration haptic
  }, [markProgress]);

  const handleLayout = (e: LayoutChangeEvent) => {
    viewportHeight.current = e.nativeEvent.layout.height;
    recheckFit();
  };

  const handleContentSizeChange = (_w: number, h: number) => {
    contentHeight.current = h;
    recheckFit();
  };

  const handleFinished = async () => {
    if (!reachedEnd) return;
    try { await impactMedium(); } catch {}
    const timeTaken = stop();
    endSession();
    await clearAutoSave();
    const questions = passedQuestions ?? questionsByPassage[passage.id] ?? [];
    const telemetry = {
      regressions: regressionsRef.current,
      timeToFirstScrollMs: timeToFirstScrollMs.current,
    };

    // Catch an obvious scroll-to-the-end (implausibly fast) right here — no point
    // quizzing someone who didn't read. Skip straight to the skim screen.
    if (isSkimSpeed(passage.wordCount, timeTaken)) {
      const result = buildSessionResult(
        passage.wordCount, timeTaken, 0, questions.length, passage.difficultyLevel, telemetry,
      );
      navigation.replace('Results', { result, passageTitle: passage.title });
      return;
    }

    navigation.replace('Comprehension', { passage, questions, timeTaken, telemetry });
  };

  const handleExit = () => {
    stop();
    endSession();
    clearAutoSave();
    navigation.goBack();
  };

  const handleTogglePause = async () => {
    try { await impactLight(); } catch (err) { logger.debug('haptics failed', err); }
    toggle();
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    contentHeight.current  = contentSize.height;
    viewportHeight.current = layoutMeasurement.height;

    const progress = readingProgress(
      contentSize.height,
      layoutMeasurement.height,
      contentOffset.y,
    );

    // Telemetry: time from session start to first real scroll
    if (timeToFirstScrollMs.current === 0 && progress > 0.01 && sessionStartedAt.current > 0) {
      timeToFirstScrollMs.current = Date.now() - sessionStartedAt.current;
    }
    // Telemetry: count meaningful scroll-backs (a positive signal of careful reading)
    if (progress < lastProgressRef.current - 0.03) {
      regressionsRef.current += 1;
    }
    lastProgressRef.current = progress;

    markProgress(progress, true);
  };

  const diffColor = passage.difficultyLevel === 'advanced'
    ? Colors.difficulty.intermediate
    : passage.difficultyLevel === 'intermediate'
    ? Colors.accent
    : Colors.difficulty.beginner;

  const fontSize = FONT_SIZES[fontSizeIdx];

  return (
    <View style={styles.fullScreen}>
      <StatusBar hidden={Platform.OS === 'ios'} barStyle="dark-content" />

      {/* Reading progress bar — always visible */}
      <View style={[styles.progressBar, { paddingTop: insets.top }]}>
        <ProgressBar progress={scrollProgress} height={3} color={diffColor} animated={false} />
      </View>

      {/* Top controls */}
      <Animated.View
        style={[styles.topBar, { opacity: controlsOpacity, paddingTop: insets.top + 8 }]}
        pointerEvents={showControls ? 'auto' : 'none'}
      >
        <TouchableOpacity
          onPress={handleExit}
          style={styles.iconBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel="Exit reading session"
          accessibilityHint="Discards this session and returns to the previous screen"
        >
          <Text style={styles.exitText} importantForAccessibility="no">✕</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleTogglePause}
          style={styles.timerBtn}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={
            isPaused
              ? `Paused at ${formatTimeClock(elapsed)}. Resume reading`
              : `Reading for ${formatTimeClock(elapsed)}. Pause`
          }
          accessibilityState={{ selected: isPaused }}
        >
          <Text style={styles.timerText} importantForAccessibility="no">{formatTimeClock(elapsed)}</Text>
          {isPaused && (
            <View style={styles.pausedBadge}>
              <Text style={styles.pausedText}>PAUSED</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => { setShowFontPanel(p => !p); showControlsNow(); }}
          style={styles.iconBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel="Text size"
          accessibilityState={{ expanded: showFontPanel }}
        >
          <Text style={styles.fontSizeIcon} importantForAccessibility="no">Aa</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Font size panel */}
      <Animated.View
        style={[styles.fontPanel, { opacity: fontPanelOpacity, paddingTop: insets.top + 56 }]}
        pointerEvents={showFontPanel && showControls ? 'auto' : 'none'}
      >
        <View style={styles.fontPanelInner}>
          {FONT_SIZES.map((size, i) => (
            <TouchableOpacity
              key={size}
              style={[styles.fontBtn, fontSizeIdx === i && styles.fontBtnActive]}
              onPress={() => { setFontSizeIdx(i as FontSizeIndex); selection(); }}
              accessibilityRole="radio"
              accessibilityLabel={`Text size ${i + 1} of ${FONT_SIZES.length}`}
              accessibilityState={{ selected: fontSizeIdx === i }}
            >
              <Text style={[styles.fontBtnText, { fontSize: size - 4 }, fontSizeIdx === i && styles.fontBtnTextActive]}>
                Aa
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>

      {/* Tap anywhere to reveal controls */}
      {/* Tap anywhere to reveal the controls. Hidden from assistive tech: it
          spans the screen, so exposing it would put an unlabelled button over
          the passage and swallow the reader's own gestures. The controls it
          reveals are reachable directly. */}
      <TouchableOpacity
        style={StyleSheet.absoluteFillObject}
        onPress={showControlsNow}
        activeOpacity={1}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      />

      {/* Passage */}
      <Animated.ScrollView
        style={[styles.scroll, { opacity: fadeAnim }]}
        contentContainerStyle={[
          styles.textContent,
          { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onLayout={handleLayout}
        onContentSizeChange={handleContentSizeChange}
        scrollEnabled={!isPaused}
        testID="reading-scroll"
      >
        <View style={styles.passageHeader}>
          <Text style={[styles.passageTitle, { fontSize: fontSize + 2 }]}>{passage.title}</Text>
          <View style={styles.metaRow}>
            <View style={[styles.diffChip, { backgroundColor: diffColor + '20' }]}>
              <Text style={[styles.diffChipText, { color: diffColor }]}>{passage.difficultyLevel}</Text>
            </View>
            <Text style={styles.metaSep}>·</Text>
            <Text style={styles.metaText}>{passage.topic}</Text>
            <Text style={styles.metaSep}>·</Text>
            <Text style={styles.metaText}>~{passage.estimatedMinutes} min</Text>
          </View>
        </View>

        <Text style={[styles.passageText, { fontSize, lineHeight: fontSize * 1.9 }]}>
          {passage.text}
        </Text>
      </Animated.ScrollView>

      {/* Pause overlay */}
      {isPaused && (
        <View style={styles.pauseOverlay}>
          <TouchableOpacity
            onPress={handleTogglePause}
            style={styles.resumeButton}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Resume reading"
          >
            <Text style={styles.resumeIcon} importantForAccessibility="no">▶</Text>
            <Text style={styles.resumeText}>Tap to Resume</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Bottom bar — always visible so the finish button never disappears */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 8 }]}>
        <TouchableOpacity
          style={[styles.finishBtn, !reachedEnd && styles.finishBtnDim]}
          onPress={handleFinished}
          disabled={!reachedEnd}
          activeOpacity={0.85}
          testID="finish-reading-button"
          accessibilityRole="button"
          accessibilityLabel={
            reachedEnd
              ? "I've finished reading"
              : `Read to the end to continue. ${Math.round(scrollProgress * 100)} percent read`
          }
          accessibilityState={{ disabled: !reachedEnd }}
        >
          <Text style={styles.finishBtnText}>
            {reachedEnd ? "I've Finished Reading →" : 'Read to the end to continue'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.scrollHint}>
          {reachedEnd ? '✓ End reached' : `${Math.round(scrollProgress * 100)}% read`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fullScreen: { flex: 1, backgroundColor: Colors.background },

  progressBar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20 },

  topBar: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing['2xl'], paddingBottom: Spacing.sm,
    backgroundColor: Colors.background + 'F2',
  },
  // 44x44 is the iOS HIG minimum and WCAG 2.5.5 Target Size (Level AAA);
  // Android asks for 48dp. These were 36x36.
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  exitText: { fontSize: Typography.fontSizes.base, color: Colors.textSecondary },
  fontSizeIcon: { fontSize: Typography.fontSizes.sm, color: Colors.textSecondary, fontWeight: Typography.fontWeights.semibold },

  timerBtn: { alignItems: 'center', gap: 2 },
  timerText: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text,
    fontVariant: ['tabular-nums'],
  },
  pausedBadge: {
    backgroundColor: Colors.warningLight, borderRadius: Radii.full,
    paddingHorizontal: Spacing.sm, paddingVertical: 2,
  },
  pausedText: {
    fontSize: Typography.fontSizes.xs, color: Colors.warning,
    fontWeight: Typography.fontWeights.bold, letterSpacing: Typography.letterSpacing.wider,
  },

  // Font panel
  fontPanel: {
    position: 'absolute', left: 0, right: 0, zIndex: 15,
    alignItems: 'flex-end', paddingHorizontal: Spacing['2xl'],
  },
  fontPanelInner: {
    flexDirection: 'row', gap: Spacing.xs,
    backgroundColor: Colors.surface, borderRadius: Radii.lg,
    padding: Spacing.xs,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 8, elevation: 6,
  },
  fontBtn: {
    width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
    borderRadius: Radii.md,
  },
  fontBtnActive: { backgroundColor: Colors.primary },
  fontBtnText: { color: Colors.textSecondary, fontWeight: Typography.fontWeights.medium },
  fontBtnTextActive: { color: Colors.textInverse },

  scroll: { flex: 1 },
  textContent: { paddingHorizontal: Spacing['2xl'] },

  passageHeader: { gap: Spacing.sm, marginBottom: Spacing['2xl'] },
  passageTitle: {
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text,
    letterSpacing: Typography.letterSpacing.tight,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
  diffChip: { paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radii.full },
  diffChipText: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.semibold, textTransform: 'capitalize' },
  metaSep: { fontSize: Typography.fontSizes.sm, color: Colors.textTertiary },
  metaText: { fontSize: Typography.fontSizes.sm, color: Colors.textTertiary },

  passageText: { color: Colors.text, fontWeight: '400', letterSpacing: 0.1 },

  pauseOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.background + 'E8',
    alignItems: 'center', justifyContent: 'center', zIndex: 30,
  },
  resumeButton: {
    alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.xl, paddingHorizontal: Spacing['3xl'],
    borderRadius: Radii.xl,
  },
  resumeIcon: { fontSize: 32, color: Colors.textInverse },
  resumeText: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.semibold, color: Colors.textInverse },

  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 10,
    alignItems: 'center', gap: Spacing.xs,
    paddingHorizontal: Spacing['2xl'], paddingTop: Spacing.base,
    backgroundColor: Colors.background + 'F2',
    borderTopWidth: 1, borderTopColor: Colors.border,
  },
  finishBtn: {
    width: '100%', backgroundColor: Colors.primary,
    paddingVertical: Spacing.base, borderRadius: Radii.md, alignItems: 'center',
  },
  finishBtnDim: { opacity: 0.45 },
  finishBtnText: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.semibold, color: Colors.textInverse },
  scrollHint: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },
});
