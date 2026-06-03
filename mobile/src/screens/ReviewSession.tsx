import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Colors, Typography, Spacing, Radii } from '../constants/theme';
import { useAuthStore, useReviewStore } from '../store';
import { ProgressBar } from '../components/common';
import { isDue, withinLastDays } from '../utils/dates';
import { ReviewItem } from '../types';

type ReviewMode = 'due' | 'weekly';

interface Props {
  onClose: () => void;
  mode?: ReviewMode;
}

const WEEKLY_WINDOW_DAYS = 7;
const WEEKLY_CAP = 25;

export default function ReviewSession({ onClose, mode = 'due' }: Props) {
  const { user } = useAuthStore();
  const items = useReviewStore((s) => s.items);
  const gradeItem = useReviewStore((s) => s.gradeItem);
  const markWeeklyReviewed = useReviewStore((s) => s.markWeeklyReviewed);

  // Snapshot the queue once on mount — grading updates due dates, so we don't
  // want the list reshuffling underneath the user mid-review.
  const queue = useMemo<ReviewItem[]>(() => {
    const all = Object.values(items);
    if (mode === 'weekly') {
      return all.filter((it) => withinLastDays(it.createdAt, WEEKLY_WINDOW_DAYS)).slice(0, WEEKLY_CAP);
    }
    return all.filter((it) => isDue(it.due));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  const total = queue.length;
  const current = queue[index];
  const finished = !current;

  // Record the weekly review as done once the user reaches the end of it.
  useEffect(() => {
    if (finished && mode === 'weekly' && user) markWeeklyReviewed(user.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  if (finished) {
    return (
      <DoneView
        reviewed={total}
        correct={correctCount}
        onClose={onClose}
        weekly={mode === 'weekly'}
        caughtUp={total === 0}
      />
    );
  }

  const q = current.question;

  const choose = (optIdx: number) => {
    if (revealed) return;
    const correct = optIdx === q.correctAnswer;
    setSelected(optIdx);
    setRevealed(true);
    if (correct) setCorrectCount((c) => c + 1);
    try {
      if (correct) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch {}
    if (user) gradeItem(current.questionId, correct, user.id);
  };

  const next = () => {
    setSelected(null);
    setRevealed(false);
    setIndex((i) => i + 1);
  };

  const isLast = index + 1 >= total;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.kicker}>{mode === 'weekly' ? 'WEEKLY REVIEW' : 'REVIEW'}</Text>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={styles.close}>✕</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.progressText}>{index + 1} of {total}</Text>
        <ProgressBar
          progress={(index + (revealed ? 1 : 0)) / total}
          color={Colors.accent}
          height={4}
          style={{ marginTop: Spacing.sm }}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.context}>From “{current.passageTitle}”</Text>
        <Text style={styles.question}>{q.question}</Text>

        <View style={styles.options}>
          {q.options.map((opt, optIdx) => {
            const isSel = selected === optIdx;
            const isAns = optIdx === q.correctAnswer;
            const showCorrect = revealed && isAns;
            const showWrong = revealed && isSel && !isAns;
            return (
              <TouchableOpacity
                key={optIdx}
                activeOpacity={0.8}
                disabled={revealed}
                onPress={() => choose(optIdx)}
                style={[
                  styles.option,
                  isSel && !revealed && styles.optionSelected,
                  showCorrect && styles.optionCorrect,
                  showWrong && styles.optionWrong,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    showCorrect ? { color: Colors.success, fontWeight: Typography.fontWeights.medium } : undefined,
                    showWrong ? { color: Colors.error } : undefined,
                  ]}
                >
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {revealed && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.nextBtn} onPress={next} activeOpacity={0.85}>
            <Text style={styles.nextBtnText}>{isLast ? 'Finish' : 'Next →'}</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

function DoneView({
  reviewed,
  correct,
  onClose,
  caughtUp,
  weekly,
}: {
  reviewed: number;
  correct: number;
  onClose: () => void;
  caughtUp?: boolean;
  weekly?: boolean;
}) {
  const title = caughtUp ? 'All caught up' : weekly ? 'Weekly review done' : 'Review complete';
  const icon = caughtUp ? '✓' : '🎉';
  const body = caughtUp
    ? 'Nothing to review right now. Read a passage and its key ideas will come back over the next few days.'
    : `You revisited ${reviewed} ${reviewed === 1 ? 'card' : 'cards'} and got ${correct} right. ${
        weekly
          ? 'Consolidating the week is how it sticks for the long haul.'
          : 'Spacing these out is what locks them into long-term memory.'
      }`;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.doneWrap}>
        <Text style={styles.doneIcon}>{icon}</Text>
        <Text style={styles.doneTitle}>{title}</Text>
        <Text style={styles.doneBody}>{body}</Text>
        <TouchableOpacity style={styles.nextBtn} onPress={onClose} activeOpacity={0.85}>
          <Text style={styles.nextBtnText}>Done</Text>
        </TouchableOpacity>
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
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.accent,
    letterSpacing: Typography.letterSpacing.widest,
  },
  close: { fontSize: Typography.fontSizes.base, color: Colors.textSecondary },
  progressText: { fontSize: Typography.fontSizes.sm, color: Colors.textSecondary, marginTop: Spacing.sm },

  scroll: {
    paddingHorizontal: Spacing['2xl'],
    paddingTop: Spacing.xl,
    paddingBottom: Spacing['4xl'],
    gap: Spacing.lg,
  },
  context: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: Typography.letterSpacing.wide,
  },
  question: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.text,
    lineHeight: Typography.fontSizes.lg * 1.45,
  },

  options: { gap: Spacing.sm },
  option: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  optionSelected: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  optionCorrect: { borderColor: Colors.success, backgroundColor: Colors.successLight },
  optionWrong: { borderColor: Colors.error, backgroundColor: Colors.errorLight },
  optionText: { fontSize: Typography.fontSizes.base, color: Colors.text, lineHeight: Typography.fontSizes.base * 1.4 },

  footer: {
    paddingHorizontal: Spacing['2xl'],
    paddingBottom: Spacing['2xl'],
    paddingTop: Spacing.base,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
  nextBtn: {
    width: '100%',
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.base,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  nextBtnText: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.semibold, color: Colors.textInverse },

  doneWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing['3xl'], gap: Spacing.md },
  doneIcon: { fontSize: 48 },
  doneTitle: { fontSize: Typography.fontSizes['2xl'], fontWeight: Typography.fontWeights.bold, color: Colors.text },
  doneBody: {
    fontSize: Typography.fontSizes.base,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: Typography.fontSizes.base * 1.6,
    maxWidth: 300,
    marginBottom: Spacing.md,
  },
});
