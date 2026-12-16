import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { keyboardDoneBarId } from '@/components/ui/keyboard-done-bar';
import { Chip } from '@/components/ui/chip';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { type Rpe, rpeValues } from '@/domain/rpe';
import { type CompletedWorkoutSet, isWeightSet, type WorkoutSet } from '@/domain/workout-session';
import type { SetInput } from '@/domain/workout-session-rules';
import { useTheme } from '@/hooks/use-theme';

import type { LogSetError } from '../hooks/use-workout-session';
import { useWeightUnit } from '@/features/profile/profile-context';
import { formatWeightInput, fromDisplayWeight } from '@/lib/format/weight';

/** Column widths shared with the table header in ActiveWorkout. */
export const setColumns = StyleSheet.create({
  set: { width: 36, alignItems: 'center' },
  value: { flex: 1 },
  rpe: { width: 56, alignItems: 'center' },
  check: { width: 44, alignItems: 'center' },
});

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
  const unit = useWeightUnit();
  const completed = isWeightSet(set) ? set : null;
  const isWarmup = set.kind === 'warmup';

  const [weightText, setWeightText] = useState(
    completed ? formatWeightInput(completed.weightKg, unit) : '',
  );
  const [repsText, setRepsText] = useState(completed ? String(completed.reps) : '');
  const [rpe, setRpe] = useState<Rpe | null>(completed?.rpe ?? null);
  const [isRpeOpen, setIsRpeOpen] = useState(false);
  const [error, setError] = useState<LogSetError | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleComplete() {
    // Typed in the chosen unit, stored in kg.
    const typedWeight = parseNumber(weightText);
    const weightKg =
      typedWeight === null
        ? (previousSet?.weightKg ?? Number.NaN)
        : fromDisplayWeight(typedWeight, unit);
    const reps = parseNumber(repsText) ?? previousSet?.reps ?? Number.NaN;
    setIsSaving(true);
    const result = await onLog({ weightKg, reps, rpe });
    setIsSaving(false);
    setError(result);
    if (result === null) {
      setWeightText(formatWeightInput(weightKg, unit));
      setRepsText(String(reps));
      setIsRpeOpen(false);
    }
  }

  const inputStyle = [
    styles.input,
    {
      color: theme.text,
      backgroundColor: completed ? 'transparent' : theme.backgroundSelected,
    },
  ];

  return (
    <View style={styles.container}>
      <View style={[styles.row, completed && { backgroundColor: theme.backgroundSelected }]}>
        <View style={setColumns.set}>
          {isWarmup ? (
            <View style={[styles.warmupChip, { borderColor: theme.textSecondary }]}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                {label}
              </ThemedText>
            </View>
          ) : (
            <ThemedText type="smallBold">{label}</ThemedText>
          )}
        </View>
        <View style={setColumns.value}>
          <TextInput
            value={weightText}
            onChangeText={setWeightText}
            editable={!completed}
            keyboardType="decimal-pad"
            returnKeyType="done"
            inputAccessoryViewID={keyboardDoneBarId}
            placeholder={previousSet ? formatWeightInput(previousSet.weightKg, unit) : '0'}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={t('set.weightLabel', { label, unit })}
            style={inputStyle}
          />
        </View>
        <View style={setColumns.value}>
          <TextInput
            value={repsText}
            onChangeText={setRepsText}
            editable={!completed}
            keyboardType="number-pad"
            returnKeyType="done"
            inputAccessoryViewID={keyboardDoneBarId}
            placeholder={previousSet ? String(previousSet.reps) : '0'}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={t('set.repsLabel', { label })}
            style={inputStyle}
          />
        </View>
        <View style={setColumns.rpe}>
          {!isWarmup && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('set.rpeLabel', { label })}
              accessibilityValue={{ text: rpe === null ? '–' : String(rpe) }}
              accessibilityState={{ disabled: completed !== null, expanded: isRpeOpen }}
              disabled={completed !== null}
              onPress={() => setIsRpeOpen((open) => !open)}
              style={[
                styles.rpeButton,
                !completed && { backgroundColor: theme.backgroundSelected },
                isRpeOpen && { borderColor: theme.accent },
              ]}>
              <ThemedText type="smallBold" themeColor={rpe === null ? 'textSecondary' : 'text'}>
                {rpe ?? '–'}
              </ThemedText>
            </Pressable>
          )}
        </View>
        <View style={setColumns.check}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('set.complete', { label })}
            accessibilityState={{ checked: completed !== null, disabled: isSaving || !!completed }}
            disabled={isSaving || completed !== null}
            onPress={() => void handleComplete()}
            style={[
              styles.checkButton,
              completed
                ? { backgroundColor: theme.accent, borderColor: theme.accent }
                : { borderColor: theme.textSecondary },
            ]}>
            <Icon
              name={Icons.check}
              size={18}
              color={completed ? 'textOnAccent' : 'textSecondary'}
            />
          </Pressable>
        </View>
      </View>

      {isRpeOpen && !completed && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.rpeOptions}>
          {rpeValues.map((value) => (
            <Chip
              key={value}
              label={String(value)}
              accessibilityLabel={`RPE ${value}`}
              selected={rpe === value}
              onPress={() => {
                setRpe(rpe === value ? null : value);
                setIsRpeOpen(false);
              }}
            />
          ))}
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Radius.small,
  },
  warmupChip: {
    minWidth: 28,
    height: 28,
    borderWidth: 1,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    minHeight: 40,
    borderRadius: Radius.small,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 600,
  },
  rpeButton: {
    width: 48,
    minHeight: 40,
    borderRadius: Radius.small,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkButton: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rpeOptions: { gap: Spacing.two, paddingLeft: 44 },
});
