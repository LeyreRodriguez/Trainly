import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, Icons } from './icon';

type StepperProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  formatValue?: (value: number) => string;
};

/** Settings-style row: label on the left, − value + on the right. */
export function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  formatValue = String,
}: StepperProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const canDecrease = value - step >= min;
  const canIncrease = value + step <= max;

  return (
    <View style={styles.row}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
        {label}
      </ThemedText>
      <View style={[styles.controls, { backgroundColor: theme.backgroundSelected }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.decrease', { label })}
          disabled={!canDecrease}
          onPress={() => onChange(value - step)}
          style={[styles.button, !canDecrease && styles.disabled]}>
          <Icon name={Icons.minus} size={16} />
        </Pressable>
        <ThemedText
          type="smallBold"
          style={styles.value}
          accessibilityLiveRegion="polite"
          accessibilityLabel={`${label}: ${formatValue(value)}`}>
          {formatValue(value)}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.increase', { label })}
          disabled={!canIncrease}
          onPress={() => onChange(value + step)}
          style={[styles.button, !canIncrease && styles.disabled]}>
          <Icon name={Icons.plus} size={16} color="accent" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  label: { flex: 1 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.one,
  },
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.3 },
  value: { minWidth: 44, textAlign: 'center' },
});
