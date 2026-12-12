import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { type Rpe, rpeValues } from '@/domain/rpe';
import type { CompletedWorkoutSet, WorkoutSet } from '@/domain/workout-session';
import type { SetInput } from '@/domain/workout-session-rules';
import { useTheme } from '@/hooks/use-theme';

import type { LogSetError } from '../hooks/use-workout-session';

type SetRowProps = {
  set: WorkoutSet;
  label: string;
  previousSet: CompletedWorkoutSet | null;
  onLog: (input: SetInput) => Promise<LogSetError | null>;
};

/** Parses user input, accepting both "62.5" and "62,5". Returns null when empty. */
function parseNumber(text: string): number | null {
  const trimmed = text.trim();
  return trimmed === '' ? null : Number(trimmed.replace(',', '.'));
}

export function SetRow({ set, label, previousSet, onLog }: SetRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const completed = set.status === 'completed' ? set : null;

  const [weightText, setWeightText] = useState(completed ? String(completed.weightKg) : '');
  const [repsText, setRepsText] = useState(completed ? String(completed.reps) : '');
  const [rpe, setRpe] = useState<Rpe | null>(completed?.rpe ?? null);
  const [error, setError] = useState<LogSetError | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleComplete() {
    const weightKg = parseNumber(weightText) ?? previousSet?.weightKg ?? Number.NaN;
    const reps = parseNumber(repsText) ?? previousSet?.reps ?? Number.NaN;
    setIsSaving(true);
    const result = await onLog({ weightKg, reps, rpe });
    setIsSaving(false);
    setError(result);
    if (result === null) {
      setWeightText(String(weightKg));
      setRepsText(String(reps));
    }
  }

  const inputStyle = [
    styles.input,
    { color: theme.text, backgroundColor: theme.backgroundSelected },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <ThemedText
          type="smallBold"
          themeColor={set.kind === 'warmup' ? 'textSecondary' : 'text'}
          style={styles.label}>
          {label}
        </ThemedText>
        <TextInput
          value={weightText}
          onChangeText={setWeightText}
          keyboardType="decimal-pad"
          placeholder={previousSet ? String(previousSet.weightKg) : '0'}
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel={t('set.weightLabel', { label })}
          style={inputStyle}
        />
        <ThemedText type="small" themeColor="textSecondary">
          {t('set.weightUnit')}
        </ThemedText>
        <TextInput
          value={repsText}
          onChangeText={setRepsText}
          keyboardType="number-pad"
          placeholder={previousSet ? String(previousSet.reps) : '0'}
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel={t('set.repsLabel', { label })}
          style={inputStyle}
        />
        <ThemedText type="small" themeColor="textSecondary">
          {t('set.reps')}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('set.complete', { label })}
          accessibilityState={{ checked: completed !== null, disabled: isSaving }}
          disabled={isSaving}
          onPress={() => void handleComplete()}
          style={[
            styles.checkButton,
            { backgroundColor: completed ? theme.accent : theme.backgroundSelected },
          ]}>
          <ThemedText type="smallBold" themeColor={completed ? 'textOnAccent' : 'textSecondary'}>
            ✓
          </ThemedText>
        </Pressable>
      </View>

      {set.kind === 'working' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.rpeRow}>
          <ThemedText type="small" themeColor="textSecondary">
            RPE
          </ThemedText>
          {rpeValues.map((value) => {
            const isSelected = rpe === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityLabel={`RPE ${value}`}
                accessibilityState={{ selected: isSelected }}
                onPress={() => setRpe(isSelected ? null : value)}
                style={[
                  styles.rpeChip,
                  { backgroundColor: isSelected ? theme.accent : theme.backgroundSelected },
                ]}>
                <ThemedText type="small" themeColor={isSelected ? 'textOnAccent' : 'text'}>
                  {value}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {error && (
        <ThemedText type="small" themeColor="danger" accessibilityRole="alert">
          {t(`set.errors.${error}`)}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  label: { width: 24, textAlign: 'center' },
  input: {
    width: 64,
    minHeight: 44,
    borderRadius: Spacing.two,
    textAlign: 'center',
    fontSize: 16,
  },
  checkButton: {
    width: 44,
    height: 44,
    marginLeft: 'auto',
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rpeRow: { alignItems: 'center', gap: Spacing.one, paddingLeft: 32 },
  rpeChip: {
    minWidth: 40,
    minHeight: 36,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
