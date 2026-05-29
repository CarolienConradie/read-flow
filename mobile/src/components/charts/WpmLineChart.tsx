import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Polyline, Circle, Line, Text as SvgText, Defs, LinearGradient, Stop, Path } from 'react-native-svg';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { WeeklyStats } from '../../utils/analytics';

interface WpmLineChartProps {
  weeklyStats: WeeklyStats[];
  peakWpm: number;
  height?: number;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PAD = { top: 20, right: 16, bottom: 36, left: 44 };

export default function WpmLineChart({ weeklyStats, peakWpm, height = 180 }: WpmLineChartProps) {
  const chartWidth = SCREEN_WIDTH - Spacing['2xl'] * 2 - 32;

  if (weeklyStats.length < 2) {
    return (
      <View style={[styles.placeholder, { height }]}>
        <Text style={styles.placeholderText}>Complete sessions across 2+ weeks to see your trend</Text>
      </View>
    );
  }

  const values = weeklyStats.map(w => w.avgWpm);
  const minVal = Math.max(0, Math.min(...values) - 20);
  const maxVal = Math.max(...values) + 20;
  const range = maxVal - minVal || 50;

  const innerW = chartWidth - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;

  const toX = (i: number) => PAD.left + (i / (weeklyStats.length - 1)) * innerW;
  const toY = (v: number) => PAD.top + ((maxVal - v) / range) * innerH;

  const points = weeklyStats.map((w, i) => ({ x: toX(i), y: toY(w.avgWpm), wpm: w.avgWpm, label: w.weekLabel }));
  const polylinePoints = points.map(p => `${p.x},${p.y}`).join(' ');

  // Simple linear trend line (least-squares)
  const n = points.length;
  const sumX = points.reduce((s, _, i) => s + i, 0);
  const sumY = points.reduce((s, p) => s + p.wpm, 0);
  const sumXY = points.reduce((s, p, i) => s + i * p.wpm, 0);
  const sumX2 = points.reduce((s, _, i) => s + i * i, 0);
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  const trendStart = { x: toX(0), y: toY(intercept) };
  const trendEnd   = { x: toX(n - 1), y: toY(intercept + slope * (n - 1)) };

  const trendIsUp = slope > 0.5;
  const trendColor = trendIsUp ? Colors.success : slope < -0.5 ? Colors.error : Colors.textTertiary;

  // Personal best marker
  const peakIdx = values.indexOf(Math.max(...values));
  const peakPoint = points[peakIdx];

  const gridValues = [
    Math.round(minVal + range * 0.75),
    Math.round(minVal + range * 0.5),
    Math.round(minVal + range * 0.25),
  ];

  return (
    <View>
      <Svg width={chartWidth} height={height}>
        <Defs>
          <LinearGradient id="wpmGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={Colors.accent} stopOpacity="0.15" />
            <Stop offset="1" stopColor={Colors.accent} stopOpacity="0" />
          </LinearGradient>
        </Defs>

        {/* Grid lines */}
        {gridValues.map((v, i) => {
          const y = toY(v);
          return (
            <React.Fragment key={i}>
              <Line
                x1={PAD.left} y1={y}
                x2={chartWidth - PAD.right} y2={y}
                stroke={Colors.border} strokeWidth={1} strokeDasharray="3,4"
              />
              <SvgText x={PAD.left - 6} y={y + 4} textAnchor="end" fontSize={9} fill={Colors.textTertiary}>
                {v}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Trend line */}
        <Line
          x1={trendStart.x} y1={trendStart.y}
          x2={trendEnd.x} y2={trendEnd.y}
          stroke={trendColor} strokeWidth={1.5} strokeDasharray="5,3" opacity={0.7}
        />

        {/* WPM line */}
        <Polyline
          points={polylinePoints}
          fill="none"
          stroke={Colors.accent}
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Dots */}
        {points.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={4} fill={Colors.accent} stroke={Colors.surface} strokeWidth={1.5} />
        ))}

        {/* Personal best marker */}
        <Circle cx={peakPoint.x} cy={peakPoint.y} r={7} fill="none" stroke={Colors.streak} strokeWidth={2} />
        <SvgText x={peakPoint.x} y={peakPoint.y - 14} textAnchor="middle" fontSize={9} fill={Colors.streak} fontWeight="600">
          🏆 {peakPoint.wpm}
        </SvgText>

        {/* X-axis labels — every other week to avoid crowding */}
        {points.map((p, i) => {
          if (i % 2 !== 0 && i !== points.length - 1) return null;
          const parts = weeklyStats[i].weekLabel.split(' ');
          const shortLabel = `${parts[1] ?? ''}`;
          return (
            <SvgText key={i} x={p.x} y={height - 4} textAnchor="middle" fontSize={9} fill={Colors.textTertiary}>
              {shortLabel}
            </SvgText>
          );
        })}
      </Svg>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.accent }]} />
          <Text style={styles.legendText}>Avg WPM</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendLine, { backgroundColor: trendColor }]} />
          <Text style={styles.legendText}>Trend {trendIsUp ? '↑' : slope < -0.5 ? '↓' : '→'}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.streak, width: 10, height: 10, borderRadius: 5 }]} />
          <Text style={styles.legendText}>Peak ({peakWpm} wpm)</Text>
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
  legendDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.accent },
  legendLine: { width: 16, height: 2, borderRadius: 1 },
  legendText: { fontSize: Typography.fontSizes.xs, color: Colors.textTertiary },
});
