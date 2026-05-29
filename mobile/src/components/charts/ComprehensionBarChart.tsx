import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Rect, Line, Text as SvgText } from 'react-native-svg';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { WeeklyStats } from '../../utils/analytics';

interface ComprehensionBarChartProps {
  weeklyStats: WeeklyStats[];
  height?: number;
  targetScore?: number;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PAD = { top: 20, right: 16, bottom: 36, left: 40 };
const TARGET = 75;

function barColor(score: number): string {
  if (score >= 80) return Colors.success;
  if (score >= 60) return Colors.accent;
  if (score >= TARGET) return Colors.warning;
  return Colors.error;
}

export default function ComprehensionBarChart({ weeklyStats, height = 160 }: ComprehensionBarChartProps) {
  const chartWidth = SCREEN_WIDTH - Spacing['2xl'] * 2 - 32;

  if (weeklyStats.length === 0) {
    return (
      <View style={[styles.placeholder, { height }]}>
        <Text style={styles.placeholderText}>No data yet — complete some sessions</Text>
      </View>
    );
  }

  const innerW = chartWidth - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const maxVal = 100;

  const toY = (v: number) => PAD.top + ((maxVal - v) / maxVal) * innerH;
  const targetY = toY(TARGET);

  const barWidth = Math.min(28, innerW / weeklyStats.length - 6);
  const spacing = innerW / weeklyStats.length;

  return (
    <View>
      <Svg width={chartWidth} height={height}>
        {/* Horizontal grid lines at 25, 50, 75, 100 */}
        {[25, 50, 75, 100].map(v => {
          const y = toY(v);
          return (
            <React.Fragment key={v}>
              <Line
                x1={PAD.left} y1={y}
                x2={chartWidth - PAD.right} y2={y}
                stroke={v === TARGET ? Colors.warning + '60' : Colors.border}
                strokeWidth={v === TARGET ? 1.5 : 1}
                strokeDasharray={v === TARGET ? '4,3' : '3,4'}
              />
              <SvgText x={PAD.left - 6} y={y + 4} textAnchor="end" fontSize={9} fill={v === TARGET ? Colors.warning : Colors.textTertiary}>
                {v}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Target line label */}
        <SvgText x={chartWidth - PAD.right + 4} y={targetY + 4} fontSize={8} fill={Colors.warning}>
          75%
        </SvgText>

        {/* Bars */}
        {weeklyStats.map((w, i) => {
          const barH = Math.max(2, ((w.avgComprehension) / maxVal) * innerH);
          const x = PAD.left + i * spacing + (spacing - barWidth) / 2;
          const y = PAD.top + innerH - barH;
          const color = barColor(w.avgComprehension);
          const parts = w.weekLabel.split(' ');
          const shortLabel = parts[1] ?? '';

          return (
            <React.Fragment key={i}>
              <Rect
                x={x} y={y}
                width={barWidth} height={barH}
                rx={4} ry={4}
                fill={color} opacity={0.85}
              />
              {/* Score label on bar */}
              {barH > 22 && (
                <SvgText
                  x={x + barWidth / 2} y={y + 14}
                  textAnchor="middle" fontSize={9}
                  fill={Colors.textInverse} fontWeight="600"
                >
                  {w.avgComprehension}%
                </SvgText>
              )}
              {/* X label */}
              <SvgText x={x + barWidth / 2} y={height - 4} textAnchor="middle" fontSize={9} fill={Colors.textTertiary}>
                {shortLabel}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.success }]} />
          <Text style={styles.legendText}>≥80%</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.accent }]} />
          <Text style={styles.legendText}>60–79%</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.warning }]} />
          <Text style={styles.legendText}>75–59%</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.error }]} />
          <Text style={styles.legendText}>{'<'}60%</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: 10,
  },
  placeholderText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textTertiary,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
  },
  legend: {
    flexDirection: 'row',
    gap: Spacing.base,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    flexWrap: 'wrap',
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },
});
