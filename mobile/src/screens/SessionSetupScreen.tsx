import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { selection, impactMedium } from '../utils/haptics';
import { SessionStackParamList, DifficultyLevel, PassageCategory, Passage } from '../types';
import { Colors, Typography, Spacing, Radii, Shadows } from '../constants/theme';
import { useSessionStore, useProgressStore } from '../store';
import { Button } from '../components/common';
import { recommendDifficulty } from '../utils/adaptiveDifficulty';

type Nav = NativeStackNavigationProp<SessionStackParamList>;

const DIFFICULTIES: { value: DifficultyLevel | 'any'; label: string; color: string }[] = [
  { value: 'any',          label: 'Any',          color: Colors.textSecondary },
  { value: 'beginner',     label: 'Beginner',     color: Colors.difficulty.beginner },
  { value: 'intermediate', label: 'Intermediate', color: Colors.accent },
  { value: 'advanced',     label: 'Advanced',     color: Colors.difficulty.intermediate },
];

const CATEGORIES: { value: PassageCategory | 'any'; label: string; icon: string }[] = [
  { value: 'any',        label: 'All',        icon: '📚' },
  { value: 'science',    label: 'Science',    icon: '🔬' },
  { value: 'psychology', label: 'Psychology', icon: '🧠' },
  { value: 'lifestyle',  label: 'Lifestyle',  icon: '🌿' },
  { value: 'general',    label: 'General',    icon: '💡' },
];

const DIFF_COLORS: Record<string, string> = {
  beginner: Colors.difficulty.beginner,
  intermediate: Colors.accent,
  advanced: Colors.difficulty.intermediate,
};

const DIFF_LABELS: Record<string, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export default function SessionSetupScreen() {
  const navigation = useNavigation<Nav>();
  const { filters, setFilters, loadPassage, loadPassages, advancePassage, setRecentPassageIds, getFilteredPassages, currentPassage } = useSessionStore();
  const { sessions } = useProgressStore();

  const [showCustomise, setShowCustomise] = useState(false);
  const [customiseAnim] = useState(new Animated.Value(0));

  const recommendation = useMemo(() => recommendDifficulty(sessions), [sessions]);
  const passages = getFilteredPassages();

  // Distinct passages read, most-recent-first — used to avoid repeating reads.
  const recentIds = useMemo(() => {
    const seen: string[] = [];
    for (const s of sessions) {
      if (!seen.includes(s.passageId)) seen.push(s.passageId);
    }
    return seen.slice(0, 12);
  }, [sessions]);

  // Refresh the passage library from Firestore on mount (background; bundled
  // content is already showing, so this never blocks the screen).
  useEffect(() => {
    loadPassages();
  }, [loadPassages]);

  // Feed recently-read passages into selection; if the current passage was read
  // recently, advance to a fresh one so you don't immediately re-read it.
  useEffect(() => {
    setRecentPassageIds(recentIds);
    if (currentPassage && recentIds.includes(currentPassage.id)) {
      advancePassage();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recentIds]);

  // Keep currentPassage in sync when filters change
  useEffect(() => {
    const available = getFilteredPassages();
    if (available.length > 0) {
      const stillAvailable = available.find(p => p.id === currentPassage?.id);
      if (!stillAvailable) loadPassage(available[0].id);
    }
    // currentPassage/getFilteredPassages/loadPassage are stable zustand refs;
    // we intentionally re-run only when filter fields change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.difficulty, filters.category]);

  const handleShuffle = () => {
    try { selection(); } catch {}
    advancePassage();
  };

  const handleSelectPassage = (p: Passage) => {
    try { selection(); } catch {}
    loadPassage(p.id);
    setShowCustomise(false);
    Animated.timing(customiseAnim, { toValue: 0, duration: 200, useNativeDriver: false }).start();
  };

  const handleStart = async () => {
    if (!currentPassage) return;
    try { await impactMedium(); } catch {}
    navigation.navigate('Reading', { passage: currentPassage });
  };

  const toggleCustomise = () => {
    const next = !showCustomise;
    setShowCustomise(next);
    Animated.timing(customiseAnim, {
      toValue: next ? 1 : 0,
      duration: 220,
      useNativeDriver: false,
    }).start();
  };

  if (!currentPassage) return null;

  const diffColor = DIFF_COLORS[currentPassage.difficultyLevel] ?? Colors.textSecondary;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <Text style={styles.title}>Ready to read?</Text>
          <Text style={styles.subtitle}>A passage has been picked for you.</Text>
        </View>

        {/* ── Recommendation nudge ── */}
        {recommendation && filters.difficulty !== recommendation.level && (
          <TouchableOpacity
            style={styles.nudge}
            onPress={() => setFilters({ difficulty: recommendation.level })}
            activeOpacity={0.8}
          >
            <Text style={styles.nudgeText}>
              💡 Try <Text style={{ fontWeight: Typography.fontWeights.semibold }}>{recommendation.level}</Text> — {recommendation.reason}
            </Text>
          </TouchableOpacity>
        )}

        {/* ── Featured passage card ── */}
        <View style={styles.passageCard}>
          <View style={styles.passageMeta}>
            <View style={[styles.diffBadge, { backgroundColor: diffColor + '18' }]}>
              <Text style={[styles.diffBadgeText, { color: diffColor }]}>
                {DIFF_LABELS[currentPassage.difficultyLevel]}
              </Text>
            </View>
            <Text style={styles.metaDot}>·</Text>
            <Text style={styles.metaText}>{currentPassage.topic}</Text>
            <Text style={styles.metaDot}>·</Text>
            <Text style={styles.metaText}>~{currentPassage.estimatedMinutes} min</Text>
          </View>

          <Text style={styles.passageTitle}>{currentPassage.title}</Text>

          <Text style={styles.passagePreview} numberOfLines={3}>
            {currentPassage.text.trim()}
          </Text>

          <View style={styles.passageFooter}>
            <Text style={styles.wordCount}>{currentPassage.wordCount} words</Text>
            <TouchableOpacity onPress={handleShuffle} style={styles.shuffleBtn} activeOpacity={0.7}>
              <Text style={styles.shuffleText}>↻  Shuffle</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Start button ── */}
        <Button
          label="Start Reading →"
          onPress={handleStart}
          fullWidth
          size="lg"
          style={styles.startBtn}
        />

        {/* ── Customise toggle ── */}
        <TouchableOpacity onPress={toggleCustomise} style={styles.customiseToggle} activeOpacity={0.7}>
          <Text style={styles.customiseLabel}>
            {showCustomise ? '▲ Hide options' : '▼ Change difficulty or topic'}
          </Text>
        </TouchableOpacity>

        {/* ── Customise panel ── */}
        {showCustomise && (
          <View style={styles.customisePanel}>

            {/* Difficulty */}
            <Text style={styles.filterLabel}>DIFFICULTY</Text>
            <View style={styles.pillRow}>
              {DIFFICULTIES.map(d => {
                const active = filters.difficulty === d.value;
                return (
                  <TouchableOpacity
                    key={d.value}
                    style={[styles.pill, active && { backgroundColor: d.color, borderColor: d.color }]}
                    onPress={() => { try { selection(); } catch {} setFilters({ difficulty: d.value }); }}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.pillText, active && styles.pillTextActive]}>{d.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Category */}
            <Text style={[styles.filterLabel, { marginTop: Spacing.base }]}>TOPIC</Text>
            <View style={styles.pillRow}>
              {CATEGORIES.map(c => {
                const active = filters.category === c.value;
                return (
                  <TouchableOpacity
                    key={c.value}
                    style={[styles.pill, active && { backgroundColor: Colors.accent, borderColor: Colors.accent }]}
                    onPress={() => { try { selection(); } catch {} setFilters({ category: c.value }); }}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.pillText}>
                      {c.icon} <Text style={[active && styles.pillTextActive]}>{c.label}</Text>
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Passage list */}
            {passages.length > 0 ? (
              <>
                <Text style={[styles.filterLabel, { marginTop: Spacing.base }]}>
                  PASSAGES ({passages.length})
                </Text>
                <View style={styles.passageList}>
                  {passages.map(p => {
                    const isSelected = p.id === currentPassage.id;
                    const dc = DIFF_COLORS[p.difficultyLevel] ?? Colors.textSecondary;
                    return (
                      <TouchableOpacity
                        key={p.id}
                        style={[styles.listItem, isSelected && styles.listItemActive]}
                        onPress={() => handleSelectPassage(p)}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.listDot, isSelected && { backgroundColor: Colors.accent }]}>
                          {isSelected && <Text style={styles.listCheck}>✓</Text>}
                        </View>
                        <View style={styles.listBody}>
                          <Text style={[styles.listTitle, isSelected && { color: Colors.accentDark }]}>
                            {p.title}
                          </Text>
                          <View style={styles.listMeta}>
                            <View style={[styles.listBadge, { backgroundColor: dc + '18' }]}>
                              <Text style={[styles.listBadgeText, { color: dc }]}>{p.difficultyLevel}</Text>
                            </View>
                            <Text style={styles.listMetaText}>{p.wordCount} words</Text>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            ) : (
              <View style={styles.emptyFilters}>
                <Text style={styles.emptyText}>No passages match these filters.</Text>
                <TouchableOpacity onPress={() => setFilters({ difficulty: 'any', category: 'any' })}>
                  <Text style={styles.resetText}>Reset filters</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        <View style={{ height: Spacing['3xl'] }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: {
    paddingHorizontal: Spacing['2xl'],
    paddingTop: Spacing.xl,
    paddingBottom: Spacing['4xl'],
    gap: Spacing.lg,
  },

  header: { gap: Spacing.xs },
  title: {
    fontSize: Typography.fontSizes['3xl'],
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text,
    letterSpacing: Typography.letterSpacing.tight,
  },
  subtitle: {
    fontSize: Typography.fontSizes.base,
    color: Colors.textSecondary,
  },

  nudge: {
    backgroundColor: Colors.accentLight,
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.accent,
  },
  nudgeText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text,
    lineHeight: Typography.fontSizes.sm * 1.6,
  },

  // Featured passage card
  passageCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.md,
  },
  passageMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flexWrap: 'wrap',
  },
  diffBadge: { paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radii.full },
  diffBadgeText: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.semibold, textTransform: 'capitalize' },
  metaDot: { fontSize: Typography.fontSizes.sm, color: Colors.textTertiary },
  metaText: { fontSize: Typography.fontSizes.sm, color: Colors.textTertiary },

  passageTitle: {
    fontSize: Typography.fontSizes['2xl'],
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text,
    letterSpacing: Typography.letterSpacing.tight,
    lineHeight: Typography.fontSizes['2xl'] * 1.25,
  },
  passagePreview: {
    fontSize: Typography.fontSizes.base,
    color: Colors.textSecondary,
    lineHeight: Typography.fontSizes.base * 1.65,
  },
  passageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  wordCount: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textTertiary,
    fontWeight: Typography.fontWeights.medium,
  },
  shuffleBtn: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  shuffleText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.accent,
    fontWeight: Typography.fontWeights.semibold,
  },

  startBtn: { marginTop: Spacing.xs },

  customiseToggle: {
    alignSelf: 'center',
    paddingVertical: Spacing.sm,
  },
  customiseLabel: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textSecondary,
  },

  // Customise panel
  customisePanel: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterLabel: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.textSecondary,
    letterSpacing: Typography.letterSpacing.wider,
    textTransform: 'uppercase',
  },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  pill: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.base,
    borderRadius: Radii.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  pillText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.textSecondary,
  },
  pillTextActive: { color: '#FFFFFF' },

  passageList: { gap: Spacing.sm, marginTop: Spacing.xs },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    gap: Spacing.md,
  },
  listItemActive: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  listDot: {
    width: 20, height: 20, borderRadius: Radii.full,
    borderWidth: 2, borderColor: Colors.border,
    marginTop: 2, flexShrink: 0,
    alignItems: 'center', justifyContent: 'center',
  },
  listCheck: { fontSize: 10, color: '#fff', fontWeight: Typography.fontWeights.bold },
  listBody: { flex: 1, gap: 4 },
  listTitle: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.text,
  },
  listMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  listBadge: { paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: Radii.full },
  listBadgeText: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.semibold, textTransform: 'capitalize' },
  listMetaText: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },

  emptyFilters: { alignItems: 'center', paddingVertical: Spacing.xl, gap: Spacing.sm },
  emptyText: { fontSize: Typography.fontSizes.base, color: Colors.textSecondary },
  resetText: { fontSize: Typography.fontSizes.base, color: Colors.accent, fontWeight: Typography.fontWeights.semibold },
});
