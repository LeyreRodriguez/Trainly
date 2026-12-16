import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import type { RecoveryLevel } from '@/domain/recovery';
import { useTheme } from '@/hooks/use-theme';

import { levelColor } from '../format';

type RecoveryRingProps = {
  percent: number;
  level: RecoveryLevel;
  size?: number;
};

const strokeWidth = 14;

/** Circular gauge with the overall recovery % in the middle. */
export function RecoveryRing({ percent, level, size = 168 }: RecoveryRingProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(100, Math.max(0, percent)) / 100;
  const color = theme[levelColor[level]];

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('recovery.ringLabel', {
        percent,
        level: t(`recovery.levels.${level}`),
      })}
      style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={theme.backgroundSelected}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - progress)}
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.center} pointerEvents="none">
        <ThemedText style={styles.percent}>{`${percent}%`}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('recovery.recovered')}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  percent: { fontSize: 40, lineHeight: 46, fontWeight: 800 },
});
