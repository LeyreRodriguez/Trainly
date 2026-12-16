import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { keyboardDoneBarId } from '@/components/ui/keyboard-done-bar';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { isDurationSet, type WorkoutSet } from '@/domain/workout-session';
import { useTheme } from '@/hooks/use-theme';

import type { LogSetError } from '../hooks/use-workout-session';
import { setColumns } from './set-row';

type DurationSetRowProps = {
  set: WorkoutSet;
  label: string;
  /** Planned minutes, used when the field is left empty. */
  targetMinutes: number;
  onLog: (minutes: number) => Promise<LogSetError | null>;
};

/** A cardio set: only the minutes and the check. */
export function DurationSetRow({ set, label, targetMinutes, onLog }: DurationSetRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const completed = isDurationSet(set) ? set : null;
  const [minutesText, setMinutesText] = useState(
    completed ? String(Math.round(completed.durationSeconds / 60)) : '',
  );
  const [error, setError] = useState<LogSetError | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleComplete() {
    const trimmed = minutesText.trim();
    const minutes = trimmed === '' ? targetMinutes : Number(trimmed.replace(',', '.'));
    setIsSaving(true);
    const result = await onLog(minutes);
    setIsSaving(false);
    setError(result);
    if (result === null) {
      setMinutesText(String(minutes));
    }
  }

  return (
    <View style={styles.container}>
      <View style={[styles.row, completed && { backgroundColor: theme.backgroundSelected }]}>
        <View style={setColumns.set}>
          <ThemedText type="smallBold">{label}</ThemedText>
        </View>
        <View style={styles.value}>
          <TextInput
            value={minutesText}
            onChangeText={setMinutesText}
            editable={!completed}
            keyboardType="number-pad"
            returnKeyType="done"
            inputAccessoryViewID={keyboardDoneBarId}
            placeholder={String(targetMinutes)}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={t('set.minutesLabel', { label })}
            style={[
              styles.input,
              {
                color: theme.text,
                backgroundColor: completed ? 'transparent' : theme.backgroundSelected,
              },
            ]}
          />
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
  value: { flex: 1 },
  input: {
    minHeight: 40,
    borderRadius: Radius.small,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 600,
  },
  checkButton: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
