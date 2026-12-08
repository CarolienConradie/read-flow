import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SessionStackParamList } from '../types';
import { Colors, Typography, Spacing, Radii } from '../constants/theme';
import { buildSessionResult } from '../utils/scoring';
import { ProgressBar } from '../components/common';
import { explainQuestion, AI_FEATURES_ENABLED } from '../services/aiService';
import { AI_OFF_IN_DEMO_MESSAGE } from '../config/appMode';
import { logger } from '../utils/logger';

type Nav = NativeStackNavigationProp<SessionStackParamList>;
type Route = RouteProp<SessionStackParamList, 'Comprehension'>;

export default function ComprehensionScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { passage, questions, timeTaken, telemetry } = route.params;

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [explainingId, setExplainingId] = useState<string | null>(null);
  const [explanations, setExplanations] = useState<Record<string, { explanation: string; concept: string }>>({});

  const answered = Object.keys(answers).length;
  const progress = questions.length > 0 ? answered / questions.length : 0;
  const allAnswered = answered === questions.length;

  const handleAnswer = (questionId: string, optionIdx: number) => {
    if (!submitted) setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleExplain = async (q: typeof questions[0]) => {
    if (explanations[q.id]) return;
    setExplainingId(q.id);
    try {
      const result = await explainQuestion(
        { title: passage.title, text: passage.text },
        { question: q.question, options: q.options, correctAnswer: q.correctAnswer },
        answers[q.id]
      );
      setExplanations((prev) => ({ ...prev, [q.id]: result }));
    } catch (err) {
      logger.error('[ai] explainQuestion failed', err);
      setExplanations((prev) => ({
        ...prev,
        [q.id]: { explanation: 'Could not load explanation. Please try again.', concept: 'reading comprehension' },
      }));
    } finally {
      setExplainingId(null);
    }
  };

  const handleSubmit = () => {
    setSubmitted(true);
    const correct = questions.filter((q) => answers[q.id] === q.correctAnswer).length;

    const result = buildSessionResult(
      passage.wordCount,
      timeTaken,
      correct,
      questions.length,
      passage.difficultyLevel,
      telemetry
    );

    setTimeout(() => {
      navigation.replace('Results', { result, passageTitle: passage.title });
    }, 900);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Comprehension Check</Text>
        <Text style={styles.subtitle}>{answered} of {questions.length} answered</Text>
        <ProgressBar progress={progress} color={Colors.accent} height={4} style={styles.progress} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {questions.map((q, qIdx) => {
          const userAnswer = answers[q.id];

          return (
            <View key={q.id} style={styles.questionBlock}>
              <Text style={styles.questionNumber}>Q{qIdx + 1}</Text>
              <Text style={styles.questionText}>{q.question}</Text>

              <View style={styles.options}>
                {q.options.map((option, optIdx) => {
                  const isSelected = userAnswer === optIdx;
                  const isCorrect  = submitted && optIdx === q.correctAnswer;
                  const isWrong    = submitted && isSelected && optIdx !== q.correctAnswer;

                  return (
                    <TouchableOpacity
                      key={optIdx}
                      onPress={() => handleAnswer(q.id, optIdx)}
                      activeOpacity={0.7}
                      disabled={submitted}
                      style={[
                        styles.option,
                        isSelected ? styles.optionSelected : undefined,
                        isCorrect  ? styles.optionCorrect  : undefined,
                        isWrong    ? styles.optionWrong    : undefined,
                      ]}
                    >
                      <View style={[
                        styles.bullet,
                        isSelected ? styles.bulletSelected : undefined,
                        isCorrect  ? styles.bulletCorrect  : undefined,
                        isWrong    ? styles.bulletWrong    : undefined,
                      ]}>
                        <Text style={[styles.bulletText, (isSelected || isCorrect || isWrong) && styles.bulletTextActive]}>
                          {String.fromCharCode(65 + optIdx)}
                        </Text>
                      </View>
                      <Text style={[
                        styles.optionText,
                        isSelected ? { color: Colors.accentDark, fontWeight: Typography.fontWeights.medium } : undefined,
                        isCorrect  ? { color: Colors.success } : undefined,
                        isWrong    ? { color: Colors.error }   : undefined,
                      ]}>
                        {option}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {submitted && (
                <TouchableOpacity
                  style={styles.explainBtn}
                  onPress={() => handleExplain(q)}
                  activeOpacity={0.8}
                  disabled={explainingId === q.id || !AI_FEATURES_ENABLED}
                >
                  {explainingId === q.id ? (
                    <ActivityIndicator size="small" color={Colors.accent} />
                  ) : explanations[q.id] ? (
                    <View style={styles.explanationPanel}>
                      <Text style={styles.explanationConcept}>
                        {explanations[q.id].concept}
                      </Text>
                      <Text style={styles.explanationText}>
                        {explanations[q.id].explanation}
                      </Text>
                    </View>
                  ) : AI_FEATURES_ENABLED ? (
                    <Text style={styles.explainBtnText}>💡 Explain this to me</Text>
                  ) : (
                    <Text style={styles.explainOffText}>{AI_OFF_IN_DEMO_MESSAGE}</Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.submitBtn, (!allAnswered || submitted) && styles.submitBtnDim]}
          onPress={handleSubmit}
          disabled={!allAnswered || submitted}
          activeOpacity={0.85}
          testID="submit-answers-button"
        >
          <Text style={styles.submitBtnText}>
            {submitted ? 'Calculating…' : 'Submit Answers'}
          </Text>
        </TouchableOpacity>
        {!allAnswered && !submitted ? (
          <Text style={styles.hint}>Answer all {questions.length} questions to continue</Text>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: Spacing['2xl'],
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.base,
    gap: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: { fontSize: Typography.fontSizes.xl, fontWeight: Typography.fontWeights.bold, color: Colors.text },
  subtitle: { fontSize: Typography.fontSizes.sm, color: Colors.textSecondary },
  progress: { marginTop: Spacing.sm },

  scroll: { paddingHorizontal: Spacing['2xl'], paddingTop: Spacing.xl, paddingBottom: Spacing['4xl'], gap: Spacing['2xl'] },

  questionBlock: { gap: Spacing.md },
  questionNumber: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: Typography.letterSpacing.widest,
  },
  questionText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text,
    lineHeight: Typography.fontSizes.md * 1.5,
  },
  options: { gap: Spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  optionSelected: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  optionCorrect:  { borderColor: Colors.success, backgroundColor: Colors.successLight },
  optionWrong:    { borderColor: Colors.error,   backgroundColor: Colors.errorLight },
  bullet: {
    width: 28, height: 28, borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  bulletSelected: { backgroundColor: Colors.accent },
  bulletCorrect:  { backgroundColor: Colors.success },
  bulletWrong:    { backgroundColor: Colors.error },
  bulletText: { fontSize: Typography.fontSizes.xs, fontWeight: Typography.fontWeights.bold, color: Colors.textSecondary },
  bulletTextActive: { color: Colors.textInverse },
  optionText: { flex: 1, fontSize: Typography.fontSizes.base, color: Colors.text, lineHeight: Typography.fontSizes.base * 1.4, paddingTop: 4 },

  footer: {
    paddingHorizontal: Spacing['2xl'],
    paddingBottom: Spacing['2xl'],
    paddingTop: Spacing.base,
    gap: Spacing.sm,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
  submitBtn: {
    width: '100%',
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.base,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  submitBtnDim: { opacity: 0.45 },
  submitBtnText: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.semibold, color: Colors.textInverse },
  hint: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },

  explainBtn: {
    marginTop: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  explainOffText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textTertiary,
  },
  explainBtnText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.accent,
    fontWeight: Typography.fontWeights.medium,
  },
  explanationPanel: {
    backgroundColor: Colors.accentLight,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  explanationConcept: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.accentDark,
    textTransform: 'uppercase',
    letterSpacing: Typography.letterSpacing.wider,
  },
  explanationText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text,
    lineHeight: Typography.fontSizes.sm * 1.6,
  },
});
