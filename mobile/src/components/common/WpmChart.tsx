import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Polyline, Circle, Line, Text as SvgText } from 'react-native-svg';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { ReadingSession } from '../../types';

interface WpmChartProps {
  sessions: ReadingSession[];
  height?: number;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_PADDING = { top: 16, right: 16, bottom: 32, left: 40 };

export default function WpmChart({ sessions, height = 160 }: WpmChartProps) {
  const chartWidth = SCREEN_WIDTH - Spacing['2xl'] * 2 - 32;
  const chartHeight = height;

  const recent = sessions.slice(0, 10).reverse();

  if (recent.length < 2) {
    return (
      <View style={[styles.placeholder, { height }]}>
        <Text style={styles.placeholderText}>Complete more sessions to see your trend</Text>
      </View>
    );
  }

  const wpmValues = recent.map((s) => s.wpm);
  const minWpm = Math.min(...wpmValues);
  const maxWpm = Math.max(...wpmValues);
  const range = maxWpm - minWpm || 50;

  const innerW = chartWidth - CHART_PADDING.left - CHART_PADDING.right;
  const innerH = chartHeight - CHART_PADDING.top - CHART_PADDING.bottom;

  const points = recent.map((s, i) => {
    const x = CHART_PADDING.left + (i / (recent.length - 1)) * innerW;
    const y = CHART_PADDING.top + ((maxWpm - s.wpm) / range) * innerH;
    return { x, y, wpm: s.wpm };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <View>
      <Svg width={chartWidth} height={chartHeight}>
        {/* Gridlines */}
        {[0, 0.5, 1].map((t) => {
          const y = CHART_PADDING.top + t * innerH;
          const label = Math.round(maxWpm - t * range);
          return (
            <React.Fragment key={t}>
              <Line
                x1={CHART_PADDING.left}
                y1={y}
                x2={chartWidth - CHART_PADDING.right}
                y2={y}
                stroke={Colors.border}
                strokeWidth={1}
                strokeDasharray="4,4"
              />
              <SvgText
                x={CHART_PADDING.left - 6}
                y={y + 4}
                textAnchor="end"
                fontSize={9}
                fill={Colors.textTertiary}
              >
                {label}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Line */}
        <Polyline
          points={polylinePoints}
          fill="none"
          stroke={Colors.accent}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Dots */}
        {points.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={3.5} fill={Colors.accent} />
        ))}
      </Svg>
      <Text style={styles.axisLabel}>Last {recent.length} sessions</Text>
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
  axisLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
});
