import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type StepperProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  formatValue?: (value: number) => string;
};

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
    <View style={styles.container}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.decrease', { label })}
          disabled={!canDecrease}
          onPress={() => onChange(value - step)}
          style={[
            styles.button,
            { backgroundColor: theme.backgroundSelected, opacity: canDecrease ? 1 : 0.4 },
          ]}>
          <ThemedText type="smallBold">−</ThemedText>
        </Pressable>
        <ThemedText type="smallBold" style={styles.value}>
          {formatValue(value)}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.increase', { label })}
          disabled={!canIncrease}
          onPress={() => onChange(value + step)}
          style={[
            styles.button,
            { backgroundColor: theme.backgroundSelected, opacity: canIncrease ? 1 : 0.4 },
          ]}>
          <ThemedText type="smallBold">+</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.one },
  controls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  button: {
    width: 44,
    height: 44,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { minWidth: 48, textAlign: 'center' },
});
