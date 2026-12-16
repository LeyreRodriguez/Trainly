import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ChartPoint = { label: string; value: number };

type LineChartProps = {
  points: readonly ChartPoint[];
  formatValue: (value: number) => string;
  /** Read by VoiceOver instead of the drawing: summarize the trend in words. */
  accessibilityLabel: string;
  height?: number;
};

const padding = { top: 36, right: 16, bottom: 8, left: 16 };
const bubbleHeight = 24;

/** Simple line chart: the line, a dot per point and the last value in a bubble. */
export function LineChart({
  points,
  formatValue,
  accessibilityLabel,
  height = 160,
}: LineChartProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);

  function handleLayout(event: LayoutChangeEvent) {
    setWidth(event.nativeEvent.layout.width);
  }

  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  // A flat series is drawn in the middle instead of dividing by zero.
  const range = max - min || 1;
  const plotWidth = Math.max(0, width - padding.left - padding.right);
  const plotHeight = height - padding.top - padding.bottom;

  const coordinates = points.map((point, index) => ({
    x:
      padding.left +
      (points.length === 1 ? plotWidth / 2 : (plotWidth * index) / (points.length - 1)),
    y:
      max === min
        ? padding.top + plotHeight / 2
        : padding.top + plotHeight * (1 - (point.value - min) / range),
  }));
  const path = coordinates
    .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
  const last = coordinates[coordinates.length - 1];
  const lastLabel = points.length > 0 ? formatValue(points[points.length - 1].value) : '';
  const bubbleWidth = lastLabel.length * 7.5 + 16;
  const bubbleX = last ? Math.min(Math.max(last.x - bubbleWidth / 2, 0), width - bubbleWidth) : 0;

  // Only the first, middle and last labels fit on a phone.
  const labelIndexes = new Set([0, Math.floor((points.length - 1) / 2), points.length - 1]);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <View style={{ height }} onLayout={handleLayout}>
        {width > 0 && last && (
          <Svg width={width} height={height}>
            {[0, 0.5, 1].map((fraction) => (
              <Line
                key={fraction}
                x1={padding.left}
                x2={width - padding.right}
                y1={padding.top + plotHeight * fraction}
                y2={padding.top + plotHeight * fraction}
                stroke={theme.backgroundSelected}
                strokeWidth={1}
              />
            ))}
            <Path
              d={path}
              stroke={theme.accent}
              strokeWidth={3}
              fill="none"
              strokeLinejoin="round"
            />
            {coordinates.map(({ x, y }, index) => (
              <Circle
                key={index}
                cx={x}
                cy={y}
                r={index === coordinates.length - 1 ? 6 : 3.5}
                fill={index === coordinates.length - 1 ? theme.accent : theme.backgroundElement}
                stroke={theme.accent}
                strokeWidth={2}
              />
            ))}
            <Rect
              x={bubbleX}
              y={Math.max(0, last.y - bubbleHeight - 12)}
              width={bubbleWidth}
              height={bubbleHeight}
              rx={bubbleHeight / 2}
              fill={theme.accent}
            />
            <SvgText
              x={bubbleX + bubbleWidth / 2}
              y={Math.max(0, last.y - bubbleHeight - 12) + 16}
              fill={theme.textOnAccent}
              fontSize={13}
              fontWeight="700"
              textAnchor="middle">
              {lastLabel}
            </SvgText>
          </Svg>
        )}
      </View>
      <View style={styles.labels}>
        {points.map((point, index) => (
          <ThemedText
            key={index}
            type="small"
            themeColor="textSecondary"
            style={[styles.label, !labelIndexes.has(index) && styles.hiddenLabel]}
            numberOfLines={1}>
            {point.label}
          </ThemedText>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.one,
    marginTop: Spacing.one,
  },
  label: { fontSize: 12 },
  hiddenLabel: { opacity: 0 },
});
