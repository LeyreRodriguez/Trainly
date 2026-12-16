import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { keyboardDoneBarId } from '@/components/ui/keyboard-done-bar';
import { Button } from '@/components/ui/button';
import { Icon, Icons } from '@/components/ui/icon';
import { MoveButtons } from '@/components/ui/move-buttons';
import { Stepper } from '@/components/ui/stepper';
import { Radius, Spacing } from '@/constants/theme';
import {
  maxExerciseNotesLength,
  maxTargetDurationSeconds,
  minTargetDurationSeconds,
  type RoutineExerciseDraft,
} from '@/domain/routine-rules';
import { addSet, canAddSet, canRemoveSet, removeSet } from '@/domain/routine-sets';
import type { SetKind } from '@/domain/workout-session';
import { useTheme } from '@/hooks/use-theme';
import { formatDuration } from '@/lib/format/duration';

type RoutineExerciseEditorProps = {
  draft: RoutineExerciseDraft;
  /** Already translated, for accessibility labels. */
  exerciseName: string;
  onChange: (draft: RoutineExerciseDraft) => void;
  onRemove: () => void;
  /** Missing when the exercise is already first. */
  onMoveUp?: () => void;
  /** Missing when the exercise is already last. */
  onMoveDown?: () => void;
};

/** Body of an expanded exercise card: its sets, targets, details and the remove button. */
export function RoutineExerciseEditor({
  draft,
  exerciseName,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
}: RoutineExerciseEditorProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  // Cardio is planned in minutes: no reps, no rest and no warm-ups.
  const isCardio = draft.targetDurationSeconds !== null;
  const targetMinutes = Math.round((draft.targetDurationSeconds ?? 0) / 60);

  const rows: { kind: SetKind; number: number }[] = [
    ...Array.from({ length: draft.warmupSets }, (_, index) => ({
      kind: 'warmup' as const,
      number: index + 1,
    })),
    ...Array.from({ length: draft.workingSets }, (_, index) => ({
      kind: 'working' as const,
      number: index + 1,
    })),
  ];

  return (
    <View style={styles.container}>
      <View style={styles.section}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t('planning.setsSection')}
        </ThemedText>
        {rows.map((row) => (
          <SetRow
            key={`${row.kind}-${row.number}`}
            kind={row.kind}
            number={row.number}
            target={
              isCardio
                ? t('planning.durationValue', { minutes: targetMinutes })
                : t('planning.repsRange', {
                    range: `${draft.targetRepsMin}–${draft.targetRepsMax}`,
                  })
            }
            canRemove={canRemoveSet(draft, row.kind)}
            onRemove={() => onChange(removeSet(draft, row.kind))}
          />
        ))}
        <View style={styles.addRow}>
          {canAddSet(draft, 'working') && (
            <Button
              variant="outline"
              label={t('planning.addWorkingSet')}
              icon={<Icon name={Icons.plus} size={16} color="accent" />}
              accessibilityLabel={t('planning.addWorkingSetLabel')}
              onPress={() => onChange(addSet(draft, 'working'))}
            />
          )}
          {!isCardio && canAddSet(draft, 'warmup') && (
            <Button
              variant="outline"
              label={t('planning.addWarmupSet')}
              icon={<Icon name={Icons.plus} size={16} color="accent" />}
              accessibilityLabel={t('planning.addWarmupSetLabel')}
              onPress={() => onChange(addSet(draft, 'warmup'))}
            />
          )}
        </View>
      </View>

      {isCardio ? (
        <View style={styles.section}>
          <Stepper
            label={t('planning.duration')}
            value={targetMinutes}
            min={minTargetDurationSeconds / 60}
            max={maxTargetDurationSeconds / 60}
            formatValue={(minutes) => t('planning.durationValue', { minutes })}
            onChange={(minutes) => onChange({ ...draft, targetDurationSeconds: minutes * 60 })}
          />
        </View>
      ) : (
        <View style={styles.section}>
          <Stepper
            label={t('planning.repsMin')}
            value={draft.targetRepsMin}
            min={1}
            max={50}
            onChange={(targetRepsMin) => onChange({ ...draft, targetRepsMin })}
          />
          <Stepper
            label={t('planning.repsMax')}
            value={draft.targetRepsMax}
            min={1}
            max={50}
            onChange={(targetRepsMax) => onChange({ ...draft, targetRepsMax })}
          />
          <Stepper
            label={t('planning.rest')}
            value={draft.targetRestSeconds}
            min={0}
            max={600}
            step={15}
            formatValue={formatDuration}
            onChange={(targetRestSeconds) => onChange({ ...draft, targetRestSeconds })}
          />
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.notesHeader}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {t('planning.notes')}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('planning.notesCounter', {
              count: draft.notes.length,
              max: maxExerciseNotesLength,
            })}
          </ThemedText>
        </View>
        <TextInput
          value={draft.notes}
          onChangeText={(notes) => onChange({ ...draft, notes })}
          placeholder={t('planning.notesPlaceholder')}
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel={t('planning.notesLabel', { name: exerciseName })}
          multiline
          inputAccessoryViewID={keyboardDoneBarId}
          maxLength={maxExerciseNotesLength}
          textAlignVertical="top"
          style={[
            styles.notesInput,
            { color: theme.text, backgroundColor: theme.backgroundSelected },
          ]}
        />
      </View>

      <View style={styles.footer}>
        <MoveButtons itemName={exerciseName} onMoveUp={onMoveUp} onMoveDown={onMoveDown} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('planning.removeExercise', { name: exerciseName })}
          onPress={onRemove}
          style={styles.removeButton}>
          <Icon name={Icons.trash} size={18} color="danger" />
          <ThemedText type="smallBold" themeColor="danger">
            {t('planning.remove')}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

type SetRowProps = {
  kind: SetKind;
  number: number;
  /** "8–12 reps" or "20 min". */
  target: string;
  canRemove: boolean;
  onRemove: () => void;
};

function SetRow({ kind, number, target, canRemove, onRemove }: SetRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const isWarmup = kind === 'warmup';

  return (
    <View style={[styles.setRow, { backgroundColor: theme.backgroundSelected }]}>
      <View
        style={[
          styles.badge,
          isWarmup
            ? { borderColor: theme.textSecondary, borderWidth: 1 }
            : { backgroundColor: theme.accent },
        ]}>
        <ThemedText type="smallBold" themeColor={isWarmup ? 'textSecondary' : 'textOnAccent'}>
          {isWarmup ? t('set.warmupShort') : number}
        </ThemedText>
      </View>
      <ThemedText type="small" style={styles.setLabel}>
        {isWarmup ? t('planning.warmupSet') : t('planning.workingSet')}
      </ThemedText>
      {!isWarmup && (
        <ThemedText type="small" themeColor="textSecondary">
          {target}
        </ThemedText>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isWarmup
            ? t('planning.removeWarmupSet', { number })
            : t('planning.removeWorkingSet', { number })
        }
        accessibilityHint={canRemove ? undefined : t('planning.lastSetHint')}
        accessibilityState={{ disabled: !canRemove }}
        disabled={!canRemove}
        onPress={onRemove}
        hitSlop={8}
        style={[styles.trashButton, !canRemove && styles.disabled]}>
        <Icon name={Icons.trash} size={18} color={canRemove ? 'danger' : 'textSecondary'} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.three },
  section: { gap: Spacing.two },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingLeft: 12,
    borderRadius: Radius.medium,
  },
  badge: {
    minWidth: 28,
    height: 28,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setLabel: { flex: 1 },
  trashButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  addRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  notesHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  notesInput: {
    minHeight: 96,
    borderRadius: Radius.medium,
    padding: 12,
    fontSize: 16,
  },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    minHeight: 44,
  },
});
