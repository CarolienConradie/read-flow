import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, Spacing, Radii } from '../../constants/theme';
import { DailyActivity } from '../../utils/analytics';

interface ConsistencyHeatmapProps {
  dailyActivity: DailyActivity[];
  consistencyScore: number;
}

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKS_TO_SHOW = 10;
const CELL = 26;
const GAP = 4;

function cellColor(wpm: number, sessionCount: number): string {
  if (sessionCount === 0) return Colors.surfaceSecondary;
  if (wpm >= 300) return Colors.success;
  if (wpm >= 200) return Colors.accent;
  if (wpm >= 100) return Colors.accentLight;
  return Colors.borderLight;
}

function cellOpacity(sessionCount: number): number {
  if (sessionCount === 0) return 1;
  if (sessionCount >= 3) return 1;
  if (sessionCount === 2) return 0.8;
  return 0.6;
}

export default function ConsistencyHeatmap({ dailyActivity, consistencyScore }: ConsistencyHeatmapProps) {
  // Build a map of date → activity
  const activityMap = new Map<string, DailyActivity>();
  for (const d of dailyActivity) {
    activityMap.set(d.date, d);
  }

  // Generate the last WEEKS_TO_SHOW * 7 days ending today (padded to week boundary)
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun
  // Go back enough to fill a complete grid
  const totalCells = WEEKS_TO_SHOW * 7;
  const startOffset = totalCells - 1 - dayOfWeek;
  const gridStart = new Date(today);
  gridStart.setDate(gridStart.getDate() - startOffset);

  // Build grid: array of WEEKS_TO_SHOW columns, each 7 rows (Sun–Sat)
  const grid: Array<Array<{ date: string; activity: DailyActivity | null }>> = [];
  for (let w = 0; w < WEEKS_TO_SHOW; w++) {
    const col: Array<{ date: string; activity: DailyActivity | null }> = [];
    for (let d = 0; d < 7; d++) {
      const cell = new Date(gridStart);
      cell.setDate(gridStart.getDate() + w * 7 + d);
      const dateStr = cell.toISOString().split('T')[0];
      col.push({ date: dateStr, activity: activityMap.get(dateStr) ?? null });
    }
    grid.push(col);
  }

  // Month labels — detect when month changes across columns
  const monthLabels: Array<{ col: number; label: string }> = [];
  let lastMonth = -1;
  for (let w = 0; w < WEEKS_TO_SHOW; w++) {
    const firstDay = new Date(grid[w][0].date);
    if (firstDay.getMonth() !== lastMonth) {
      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      monthLabels.push({ col: w, label: months[firstDay.getMonth()] });
      lastMonth = firstDay.getMonth();
    }
  }

  const gridWidth = WEEKS_TO_SHOW * (CELL + GAP) - GAP;

  return (
    <View style={styles.container}>
      {/* Month labels row */}
      <View style={[styles.monthRow, { width: gridWidth + 24 }]}>
        <View style={{ width: 24 }} />
        {monthLabels.map((m, i) => (
          <Text
            key={i}
            style={[styles.monthLabel, { left: 24 + m.col * (CELL + GAP) }]}
          >
            {m.label}
          </Text>
        ))}
      </View>

      <View style={styles.gridRow}>
        {/* Day of week labels */}
        <View style={styles.dayLabels}>
          {DAYS.map((d, i) => (
            <Text key={i} style={[styles.dayLabel, { height: CELL, lineHeight: CELL }]}>{i % 2 === 1 ? d : ''}</Text>
          ))}
        </View>

        {/* Heatmap grid */}
        <View style={styles.grid}>
          {grid.map((col, w) => (
            <View key={w} style={[styles.col, { gap: GAP }]}>
              {col.map((cell, d) => {
                const isFuture = cell.date > today.toISOString().split('T')[0];
                const act = cell.activity;
                const color = isFuture
                  ? 'transparent'
                  : cellColor(act?.avgWpm ?? 0, act?.sessionCount ?? 0);
                const opacity = isFuture ? 0 : cellOpacity(act?.sessionCount ?? 0);
                return (
                  <View
                    key={d}
                    style={[
                      styles.cell,
                      { width: CELL, height: CELL, backgroundColor: color, opacity },
                    ]}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </View>

      {/* Legend + score */}
      <View style={styles.footer}>
        <Text style={styles.scoreText}>{consistencyScore}% active this month</Text>
        <View style={styles.legendRow}>
          <Text style={styles.legendLabel}>Less</Text>
          {[Colors.surfaceSecondary, Colors.borderLight, Colors.accentLight, Colors.accent, Colors.success].map((c, i) => (
            <View key={i} style={[styles.cell, { width: 14, height: 14, backgroundColor: c }]} />
          ))}
          <Text style={styles.legendLabel}>More</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.xs },
  monthRow: { height: 18, position: 'relative' },
  monthLabel: {
    position: 'absolute',
    fontSize: Typography.fontSizes.xs,
    color: Colors.textTertiary,
    top: 0,
  },
  gridRow: { flexDirection: 'row', gap: GAP },
  dayLabels: { width: 20, gap: GAP },
  dayLabel: {
    fontSize: 9,
    color: Colors.textTertiary,
    textAlign: 'right',
    paddingRight: 2,
  },
  grid: { flexDirection: 'row', gap: GAP },
  col: { flexDirection: 'column' },
  cell: { borderRadius: 4 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  scoreText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.textSecondary,
    fontWeight: Typography.fontWeights.medium,
  },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  legendLabel: { fontSize: 9, color: Colors.textTertiary },
});
