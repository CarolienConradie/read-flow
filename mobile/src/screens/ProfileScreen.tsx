import React, { useEffect, useState, lazy, Suspense } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { selection } from '../utils/haptics';
import { Colors, Typography, Spacing, Radii } from '../constants/theme';
import { useAuthStore, useProgressStore, usePreferencesStore } from '../store';
import { useGoalStore } from '../store/goalStore';
import { Card, StatCard, WpmChart, ProfileSkeleton } from '../components/common';
import { WPM_BENCHMARKS } from '../constants';
import { IS_DEMO_BUILD } from '../config/appMode';
import {
  requestNotificationPermission,
  scheduleDailyReminder,
  areRemindersAvailable,
  cancelDailyReminder,
  formatReminderTime,
} from '../utils/notifications';
// ComponentGallery is a dev-only styleguide — lazy-loaded so it doesn't ship
// in the production bundle when __DEV__ is false.
const ComponentGallery = __DEV__
  ? lazy(() => import('./ComponentGallery'))
  : null;

// ── WPM benchmark bar ─────────────────────────────────────────────────────

function WpmBenchmarkBar({ wpm }: { wpm: number }) {
  const max = WPM_BENCHMARKS.speed_reader;
  const pct = Math.min(wpm / max, 1);
  const ticks = [
    { label: 'Avg',  value: WPM_BENCHMARKS.average },
    { label: 'Fast', value: WPM_BENCHMARKS.fast },
    { label: '500+', value: WPM_BENCHMARKS.speed_reader },
  ];
  return (
    <View style={bk.container}>
      <View style={bk.track}>
        <View style={[bk.fill, { width: `${pct * 100}%` }]} />
        {ticks.map(t => (
          <View key={t.label} style={[bk.tick, { left: `${(t.value / max) * 100}%` as `${number}%` }]} />
        ))}
      </View>
      <View style={bk.labels}>
        {ticks.map(t => (
          <Text key={t.label} style={[bk.tickLabel, { left: `${(t.value / max) * 100}%` as `${number}%` }]}>
            {t.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const bk = StyleSheet.create({
  container: { gap: 4 },
  track: { height: 8, backgroundColor: Colors.surfaceSecondary, borderRadius: Radii.full, overflow: 'visible', position: 'relative' },
  fill: { height: '100%', backgroundColor: Colors.accent, borderRadius: Radii.full },
  tick: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: Colors.border },
  labels: { position: 'relative', height: 16 },
  tickLabel: { position: 'absolute', fontSize: 9, color: Colors.textTertiary, transform: [{ translateX: -12 }] },
});

// ── Reminder time picker (simple up/down) ─────────────────────────────────

function TimeSelector({ hour, minute, onChange }: {
  hour: number; minute: number; onChange: (h: number, m: number) => void;
}) {
  const minutes = [0, 15, 30, 45];
  const midx = minutes.indexOf(minute);

  return (
    <View style={tp.row}>
      <View style={tp.col}>
        <TouchableOpacity onPress={() => onChange((hour + 1) % 24, minute)} style={tp.arrow}>
          <Text style={tp.arrowText}>▲</Text>
        </TouchableOpacity>
        <Text style={tp.value}>{hour > 12 ? hour - 12 : hour === 0 ? 12 : hour}</Text>
        <TouchableOpacity onPress={() => onChange((hour + 23) % 24, minute)} style={tp.arrow}>
          <Text style={tp.arrowText}>▼</Text>
        </TouchableOpacity>
      </View>
      <Text style={tp.colon}>:</Text>
      <View style={tp.col}>
        <TouchableOpacity onPress={() => onChange(hour, minutes[(midx + 1) % 4])} style={tp.arrow}>
          <Text style={tp.arrowText}>▲</Text>
        </TouchableOpacity>
        <Text style={tp.value}>{String(minute).padStart(2, '0')}</Text>
        <TouchableOpacity onPress={() => onChange(hour, minutes[(midx + 3) % 4])} style={tp.arrow}>
          <Text style={tp.arrowText}>▼</Text>
        </TouchableOpacity>
      </View>
      <Text style={tp.ampm}>{hour >= 12 ? 'PM' : 'AM'}</Text>
    </View>
  );
}

const tp = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  col: { alignItems: 'center', gap: 4 },
  arrow: { padding: 6 },
  arrowText: { fontSize: Typography.fontSizes.xs, color: Colors.textSecondary },
  value: { fontSize: Typography.fontSizes.xl, fontWeight: Typography.fontWeights.bold, color: Colors.text, minWidth: 36, textAlign: 'center' },
  colon: { fontSize: Typography.fontSizes.xl, fontWeight: Typography.fontWeights.bold, color: Colors.text, marginBottom: 4 },
  ampm: { fontSize: Typography.fontSizes.sm, color: Colors.textSecondary, fontWeight: Typography.fontWeights.medium, marginLeft: 4 },
});

// ── Main screen ───────────────────────────────────────────────────────────

export default function ProfileScreen() {
  const { user, logout, resetDemo } = useAuthStore();
  const { stats, sessions, isLoading, loadProgress } = useProgressStore();
  const { goal, setGoal, loadGoal, todaySessions } = useGoalStore();
  const { darkMode, setDarkMode } = usePreferencesStore();

  const [reminderOn, setReminderOn] = useState(goal.reminderEnabled);
  // Reminders need the optional native module and a platform that can schedule
  // local notifications — neither is true on the deployed web build.
  const [remindersAvailable, setRemindersAvailable] = useState(false);
  const [showGallery, setShowGallery] = useState(false);

  useEffect(() => {
    if (user?.id) loadProgress(user.id);
    loadGoal();
  }, [user?.id, loadProgress, loadGoal]);

  useEffect(() => { setReminderOn(goal.reminderEnabled); }, [goal.reminderEnabled]);
  useEffect(() => {
    let active = true;
    areRemindersAvailable().then((ok) => { if (active) setRemindersAvailable(ok); });
    return () => { active = false; };
  }, []);

  // Demo build: no account to leave, so the button puts the seeded history
  // back instead. No confirm dialog — Alert.alert does nothing on web.
  const handleResetDemo = async () => {
    await resetDemo();
    if (user?.id) await loadProgress(user.id);
  };

  const handleLogout = async () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  const handleReminderToggle = async (value: boolean) => {
    if (!remindersAvailable) return; // the switch is disabled; belt and braces
    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert('Notifications', 'Enable notifications in Settings to use reminders.');
        return;
      }
      await setGoal({ reminderEnabled: true });
      await scheduleDailyReminder({ hour: goal.reminderHour, minute: goal.reminderMinute, enabled: true });
    } else {
      await setGoal({ reminderEnabled: false });
      await cancelDailyReminder();
    }
    await selection();
    setReminderOn(value);
  };

  const handleReminderTime = async (hour: number, minute: number) => {
    await setGoal({ reminderHour: hour, reminderMinute: minute });
    if (goal.reminderEnabled) {
      await scheduleDailyReminder({ hour, minute, enabled: true });
    }
  };

  const handleGoalTarget = async (delta: number) => {
    const next = Math.max(1, Math.min(5, goal.targetSessions + delta));
    if (next !== goal.targetSessions) {
      await setGoal({ targetSessions: next });
      await selection();
    }
  };

  if (showGallery && ComponentGallery) {
    return (
      <Suspense fallback={<View style={styles.container} />}>
        <ComponentGallery onClose={() => setShowGallery(false)} />
      </Suspense>
    );
  }

  if (isLoading && sessions.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <ProfileSkeleton />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Profile header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user?.name ?? 'R').charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
          </View>
        </View>

        {/* Key badges */}
        <View style={styles.badgeRow}>
          <View style={styles.badge}>
            <Text style={styles.badgeValue}>🔥 {stats.streak}</Text>
            <Text style={styles.badgeLabel}>Streak</Text>
          </View>
          <View style={styles.badgeDivider} />
          <View style={styles.badge}>
            <Text style={styles.badgeValue}>{stats.totalSessions}</Text>
            <Text style={styles.badgeLabel}>Sessions</Text>
          </View>
          <View style={styles.badgeDivider} />
          <View style={styles.badge}>
            <Text style={styles.badgeValue}>{stats.bestGrade}</Text>
            <Text style={styles.badgeLabel}>Best grade</Text>
          </View>
          <View style={styles.badgeDivider} />
          <View style={styles.badge}>
            <Text style={styles.badgeValue}>{stats.bestWpm || '—'}</Text>
            <Text style={styles.badgeLabel}>Best WPM</Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Performance</Text>
          <View style={styles.statsRow}>
            <StatCard label="Avg Speed" value={stats.averageWpm || '—'} unit={stats.averageWpm ? 'wpm' : undefined} accentColor={Colors.accent} />
            <StatCard label="Avg Comprehension" value={stats.averageComprehension || '—'} unit={stats.averageComprehension ? '%' : undefined} />
          </View>
        </View>

        {stats.averageWpm > 0 && (
          <Card style={styles.benchmarkCard}>
            <Text style={styles.sectionTitle}>Speed Benchmark</Text>
            <Text style={styles.benchmarkCurrent}>
              You read at{' '}
              <Text style={styles.wpmHighlight}>{stats.averageWpm} wpm</Text>
              {' '}on average
            </Text>
            <WpmBenchmarkBar wpm={stats.averageWpm} />
          </Card>
        )}

        {/* Progress chart */}
        <Card style={styles.chartCard}>
          <Text style={styles.sectionTitle}>Speed Over Time</Text>
          <WpmChart sessions={sessions} />
        </Card>

        {/* Daily goal settings */}
        <Card style={styles.settingsCard}>
          <Text style={styles.sectionTitle}>Daily Goal</Text>
          <View style={styles.goalRow}>
            <View style={styles.goalInfo}>
              <Text style={styles.goalLabel}>Sessions per day</Text>
              <Text style={styles.goalSub}>Today: {todaySessions} / {goal.targetSessions}</Text>
            </View>
            <View style={styles.goalStepper}>
              <TouchableOpacity onPress={() => handleGoalTarget(-1)} style={styles.stepBtn}>
                <Text style={styles.stepBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.goalTarget}>{goal.targetSessions}</Text>
              <TouchableOpacity onPress={() => handleGoalTarget(1)} style={styles.stepBtn}>
                <Text style={styles.stepBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {/* Reminder settings */}
        <Card style={styles.settingsCard}>
          <View style={styles.reminderHeader}>
            <View>
              <Text style={styles.sectionTitle}>Daily Reminder</Text>
              <Text style={styles.reminderSub}>
                {!remindersAvailable
                  ? 'Not available in this build'
                  : goal.reminderEnabled
                    ? `Reminder set for ${formatReminderTime(goal.reminderHour, goal.reminderMinute)}`
                    : 'Off'}
              </Text>
            </View>
            <Switch
              value={remindersAvailable && reminderOn}
              onValueChange={handleReminderToggle}
              disabled={!remindersAvailable}
              trackColor={{ false: Colors.border, true: Colors.accent }}
              thumbColor={Colors.surface}
            />
          </View>

          {!remindersAvailable && (
            <Text style={styles.reminderUnavailable}>
              Daily reminders need the mobile app. The web version can&apos;t schedule
              notifications.
            </Text>
          )}

          {remindersAvailable && reminderOn && (
            <View style={styles.timePickerSection}>
              <Text style={styles.timePickerLabel}>Reminder time</Text>
              <TimeSelector
                hour={goal.reminderHour}
                minute={goal.reminderMinute}
                onChange={handleReminderTime}
              />
            </View>
          )}
        </Card>

        {/* Dark mode */}
        <Card style={styles.settingsCard}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          <View style={styles.darkModeOptions}>
            {(['system', 'light', 'dark'] as const).map((mode) => (
              <TouchableOpacity
                key={mode}
                style={[styles.darkModeOption, darkMode === mode && styles.darkModeOptionActive]}
                onPress={() => { setDarkMode(mode); selection(); }}
                activeOpacity={0.75}
              >
                <Text style={[styles.darkModeText, darkMode === mode && styles.darkModeTextActive]}>
                  {mode === 'system' ? '📱 System' : mode === 'light' ? '☀️ Light' : '🌙 Dark'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Dev-only: in-app component gallery */}
        {__DEV__ && (
          <TouchableOpacity
            style={{ alignItems: 'center', paddingVertical: Spacing.md, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.border, borderStyle: 'dashed' }}
            onPress={() => setShowGallery(true)}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: Typography.fontSizes.sm, color: Colors.textSecondary, fontWeight: Typography.fontWeights.medium }}>
              🎨  Component Gallery (dev)
            </Text>
          </TouchableOpacity>
        )}

        {/* Sign out (or, in the public demo, start over) */}
        {IS_DEMO_BUILD ? (
          <TouchableOpacity style={styles.logoutBtn} onPress={handleResetDemo} activeOpacity={0.7} testID="reset-demo-button">
            <Text style={styles.resetDemoText}>Start the demo over</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.7}>
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        )}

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
    gap: Spacing.xl,
  },

  profileHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.base },
  avatar: { width: 56, height: 56, borderRadius: Radii.full, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: Typography.fontSizes.xl, fontWeight: Typography.fontWeights.bold, color: Colors.textInverse },
  userInfo: { flex: 1 },
  userName: { fontSize: Typography.fontSizes.lg, fontWeight: Typography.fontWeights.bold, color: Colors.text },
  userEmail: { fontSize: Typography.fontSizes.sm, color: Colors.textSecondary, marginTop: 2 },

  badgeRow: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border,
    paddingVertical: Spacing.base,
  },
  badge: { flex: 1, alignItems: 'center', gap: 4 },
  badgeDivider: { width: 1, backgroundColor: Colors.border, marginVertical: 4 },
  badgeValue: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.bold, color: Colors.text },
  badgeLabel: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary, textTransform: 'uppercase', letterSpacing: Typography.letterSpacing.wide },

  section: { gap: Spacing.sm },
  sectionTitle: { fontSize: Typography.fontSizes.base, fontWeight: Typography.fontWeights.semibold, color: Colors.text },
  statsRow: { flexDirection: 'row', gap: Spacing.sm },

  benchmarkCard: { gap: Spacing.md },
  benchmarkCurrent: { fontSize: Typography.fontSizes.base, color: Colors.textSecondary },
  wpmHighlight: { color: Colors.accent, fontWeight: Typography.fontWeights.semibold },
  chartCard: { gap: Spacing.base },

  settingsCard: { gap: Spacing.base },

  goalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  goalInfo: { gap: 2 },
  goalLabel: { fontSize: Typography.fontSizes.base, color: Colors.text },
  goalSub: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },
  goalStepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  stepBtn: {
    width: 32, height: 32, borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSecondary, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  stepBtnText: { fontSize: Typography.fontSizes.lg, color: Colors.text, lineHeight: Typography.fontSizes.lg * 1.2 },
  goalTarget: { fontSize: Typography.fontSizes.xl, fontWeight: Typography.fontWeights.bold, color: Colors.text, minWidth: 28, textAlign: 'center' },

  reminderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  reminderUnavailable: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textTertiary,
    marginTop: Spacing.sm,
    lineHeight: 18,
  },
  reminderSub: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary, marginTop: 2 },
  timePickerSection: { gap: Spacing.sm, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  timePickerLabel: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary, textTransform: 'uppercase', letterSpacing: Typography.letterSpacing.wider },

  logoutBtn: { alignItems: 'center', paddingVertical: Spacing.md },
  logoutText: { fontSize: Typography.fontSizes.base, color: Colors.error, fontWeight: Typography.fontWeights.medium },
  resetDemoText: { fontSize: Typography.fontSizes.base, color: Colors.accent, fontWeight: Typography.fontWeights.medium },

  darkModeOptions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  darkModeOption: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    alignItems: 'center',
  },
  darkModeOptionActive: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentLight,
  },
  darkModeText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.textSecondary,
  },
  darkModeTextActive: {
    color: Colors.accentDark,
  },
});
