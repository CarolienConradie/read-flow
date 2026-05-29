import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { SessionStackParamList, DifficultyLevel, PassageCategory, Passage } from '../types';
import { Colors, Typography, Spacing, Radii, Shadows } from '../constants/theme';
import { useSessionStore } from '../store';
import { useProgressStore } from '../store';
import { Button } from '../components/common';
import { recommendDifficulty } from '../utils/adaptiveDifficulty';

type Nav = NativeStackNavigationProp<SessionStackParamList>;

const DIFFICULTIES: { value: DifficultyLevel | 'any'; label: string; description: string; color: string }[] = [
  { value: 'any',          label: 'Any',          description: 'Surprise me',       color: Colors.textSecondary },
  { value: 'beginner',     label: 'Beginner',     description: '~150–200 wpm zone', color: '#16A34A' },
  { value: 'intermediate', label: 'Intermediate', description: '+25% score bonus',   color: Colors.accent },
  { value: 'advanced',     label: 'Advanced',     description: '+50% score bonus',   color: '#D97706' },
];

const CATEGORIES: { value: PassageCategory | 'any'; label: string; icon: string }[] = [
  { value: 'any',         label: 'All Topics',  icon: '📚' },
  { value: 'science',     label: 'Science',     icon: '🔬' },
  { value: 'psychology',  label: 'Psychology',  icon: '🧠' },
  { value: 'lifestyle',   label: 'Lifestyle',   icon: '🌿' },
  { value: 'general',     label: 'General',     icon: '💡' },
];

const DIFF_COLORS: Record<string, string> = {
  beginner: '#16A34A',
  intermediate: Colors.accent,
  advanced: '#D97706',
};

export default function SessionSetupScreen() {
  const navigation = useNavigation<Nav>();
  const { filters, setFilters, loadPassage, getFilteredPassages, currentPassage } = useSessionStore();
  const { sessions } = useProgressStore();
  const [selectedPassageId, setSelectedPassageId] = useState<string | null>(null);

  const recommendation = useMemo(() => recommendDifficulty(sessions), [sessions]);

  const passages = getFilteredPassages();

  useEffect(() => {
    const available = getFilteredPassages();
    if (available.length > 0) {
      const keep = available.find((p) => p.id === selectedPassageId);
      const next = keep ?? available[0];
      setSelectedPassageId(next.id);
      loadPassage(next.id);
    } else {
      setSelectedPassageId(null);
    }
  }, [filters.difficulty, filters.category]);

  const handleSelectPassage = async (p: Passage) => {
    await Haptics.selectionAsync();
    setSelectedPassageId(p.id);
    loadPassage(p.id);
  };

  const handleDifficulty = async (value: DifficultyLevel | 'any') => {
    await Haptics.selectionAsync();
    setFilters({ difficulty: value });
  };

  const handleStart = async () => {
    if (!currentPassage) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('Reading', { passage: currentPassage });
  };

  const applyRecommendation = () => {
    if (!recommendation) return;
    setFilters({ difficulty: recommendation.level });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>New Session</Text>
          <Text style={styles.subtitle}>Choose a passage and set your challenge level</Text>
        </View>

        {/* Adaptive recommendation banner */}
        {recommendation && filters.difficulty !== recommendation.level && (
          <TouchableOpacity
            style={[styles.recBanner, { borderLeftColor: DIFF_COLORS[recommendation.level] }]}
            onPress={applyRecommendation}
            activeOpacity={0.85}
          >
            <View style={styles.recTop}>
              <View style={[styles.recPill, { backgroundColor: DIFF_COLORS[recommendation.level] + '22' }]}>
                <Text style={[styles.recPillText, { color: DIFF_COLORS[recommendation.level] }]}>
                  {recommendation.level}
                </Text>
              </View>
              <Text style={styles.recLabel}>
                {recommendation.confidence === 'high' ? '● Recommended for you' : '○ Suggested'}
              </Text>
              <Text style={styles.recApply}>Apply →</Text>
            </View>
            <Text style={styles.recReason}>{recommendation.reason}</Text>
          </TouchableOpacity>
        )}

        {/* Difficulty */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Difficulty</Text>
          <View style={styles.pillRow}>
            {DIFFICULTIES.map((d) => {
              const active = filters.difficulty === d.value;
              const isRecommended = d.value !== 'any' && recommendation?.level === d.value;
              return (
                <TouchableOpacity
                  key={d.value}
                  style={[
                    styles.pill,
                    active && { backgroundColor: d.color, borderColor: d.color },
                    isRecommended && !active && styles.pillRecommended,
                  ]}
                  onPress={() => handleDifficulty(d.value)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>{d.label}</Text>
                  {isRecommended && !active && <View style={[styles.recDot, { backgroundColor: d.color }]} />}
                </TouchableOpacity>
              );
            })}
          </View>
          {filters.difficulty !== 'any' && (
            <Text style={styles.diffHint}>
              {DIFFICULTIES.find(d => d.value === filters.difficulty)?.description}
            </Text>
          )}
        </View>

        {/* Category */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Topic</Text>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((c) => {
              const active = filters.category === c.value;
              return (
                <TouchableOpacity
                  key={c.value}
                  style={[styles.categoryCard, active && styles.categoryCardActive]}
                  onPress={() => setFilters({ category: c.value })}
                  activeOpacity={0.75}
                >
                  <Text style={styles.categoryIcon}>{c.icon}</Text>
                  <Text style={[styles.categoryLabel, active && styles.categoryLabelActive]}>
                    {c.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Passage list */}
        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionLabel}>Choose Passage</Text>
            <Text style={styles.passageCount}>{passages.length} available</Text>
          </View>

          {passages.length === 0 ? (
            <View style={styles.emptyPassages}>
              <Text style={styles.emptyText}>No passages match these filters.</Text>
              <TouchableOpacity onPress={() => setFilters({ difficulty: 'any', category: 'any' })}>
                <Text style={styles.resetText}>Reset filters</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.passageList}>
              {passages.map((p) => {
                const isSelected = selectedPassageId === p.id;
                const diffColor = DIFF_COLORS[p.difficultyLevel] ?? Colors.textSecondary;
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => handleSelectPassage(p)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.passageCard, isSelected && styles.passageCardSelected]}>
                      <View style={[styles.selectionDot, isSelected && styles.selectionDotActive]}>
                        {isSelected && <Text style={styles.selectionCheck}>✓</Text>}
                      </View>
                      <View style={styles.passageBody}>
                        <View style={styles.passageMeta}>
                          <View style={[styles.diffBadge, { backgroundColor: diffColor + '20' }]}>
                            <Text style={[styles.diffBadgeText, { color: diffColor }]}>
                              {p.difficultyLevel}
                            </Text>
                          </View>
                          <Text style={styles.passageTopic}>{p.topic}</Text>
                          <Text style={styles.passageDot}>·</Text>
                          <Text style={styles.passageTopic}>~{p.estimatedMinutes} min</Text>
                        </View>
                        <Text style={[styles.passageTitle, isSelected && styles.passageTitleSelected]}>
                          {p.title}
                        </Text>
                        <Text style={styles.passageWords}>{p.wordCount} words</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        <Button
          label={currentPassage ? `Start · ${currentPassage.title}` : 'Select a Passage'}
          onPress={handleStart}
          disabled={!currentPassage}
          fullWidth
          size="lg"
          style={styles.startBtn}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: {
    paddingHorizontal: Spacing['2xl'],
    paddingTop: Spacing.xl,
    paddingBottom: Spacing['5xl'],
    gap: Spacing.xl,
  },

  header: { gap: Spacing.xs },
  title: { fontSize: Typography.fontSizes['2xl'], fontWeight: Typography.fontWeights.bold, color: Colors.text, letterSpacing: Typography.letterSpacing.tight },
  subtitle: { fontSize: Typography.fontSizes.base, color: Colors.textSecondary },

  // Recommendation banner
  recBanner: {
    backgroundColor: Colors.surface, borderRadius: Radii.md,
    padding: Spacing.md, borderLeftWidth: 3, gap: Spacing.xs, ...Shadows.sm,
  },
  recTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  recPill: { paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radii.full },
  recPillText: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.semibold, textTransform: 'capitalize' },
  recLabel: { flex: 1, fontSize: Typography.fontSizes.xs, color: Colors.textTertiary, fontWeight: Typography.fontWeights.medium },
  recApply: { fontSize: Typography.fontSizes.xs, color: Colors.accent, fontWeight: Typography.fontWeights.semibold },
  recReason: { fontSize: Typography.fontSizes.sm, color: Colors.textSecondary, lineHeight: Typography.fontSizes.sm * 1.5 },

  section: { gap: Spacing.md },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionLabel: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: Typography.letterSpacing.wider,
  },
  passageCount: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },

  // Pills
  pillRow: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingVertical: Spacing.sm, paddingHorizontal: Spacing.base,
    borderRadius: Radii.full, borderWidth: 1.5,
    borderColor: Colors.border, backgroundColor: Colors.surface,
  },
  pillRecommended: { borderColor: Colors.accent + '80', backgroundColor: Colors.accentLight },
  pillText: { fontSize: Typography.fontSizes.sm, fontWeight: Typography.fontWeights.medium, color: Colors.textSecondary },
  pillTextActive: { color: '#FFFFFF' },
  recDot: { width: 6, height: 6, borderRadius: 3 },
  diffHint: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary, marginTop: -Spacing.xs },

  // Categories
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  categoryCard: {
    flexBasis: '30%', flexGrow: 1, alignItems: 'center',
    paddingVertical: Spacing.md, paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.surface, borderRadius: Radii.md,
    borderWidth: 1.5, borderColor: Colors.border, gap: Spacing.xs,
  },
  categoryCardActive: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  categoryIcon: { fontSize: 22 },
  categoryLabel: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.medium, color: Colors.textSecondary, textAlign: 'center' },
  categoryLabelActive: { color: Colors.accentDark },

  // Passages
  passageList: { gap: Spacing.sm },
  passageCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: Colors.surface, borderRadius: Radii.lg,
    borderWidth: 1.5, borderColor: Colors.border,
    padding: Spacing.base, gap: Spacing.md,
  },
  passageCardSelected: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  selectionDot: {
    width: 20, height: 20, borderRadius: Radii.full,
    borderWidth: 2, borderColor: Colors.border,
    marginTop: 2, flexShrink: 0,
    alignItems: 'center', justifyContent: 'center',
  },
  selectionDotActive: { borderColor: Colors.accent, backgroundColor: Colors.accent },
  selectionCheck: { fontSize: 10, color: '#FFFFFF', fontWeight: Typography.fontWeights.bold },
  passageBody: { flex: 1, gap: Spacing.xs },
  passageMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, flexWrap: 'wrap' },
  diffBadge: { paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: Radii.full },
  diffBadgeText: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.semibold, textTransform: 'capitalize' },
  passageTopic: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },
  passageDot: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },
  passageTitle: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.semibold, color: Colors.text },
  passageTitleSelected: { color: Colors.accentDark },
  passageWords: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },

  emptyPassages: { alignItems: 'center', paddingVertical: Spacing['2xl'], gap: Spacing.sm },
  emptyText: { fontSize: Typography.fontSizes.base, color: Colors.textSecondary },
  resetText: { fontSize: Typography.fontSizes.base, color: Colors.accent, fontWeight: Typography.fontWeights.semibold },

  startBtn: { marginTop: Spacing.xs },
});
