import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { keyboardDoneBarId } from '@/components/ui/keyboard-done-bar';
import { Button } from '@/components/ui/button';
import { Icon, Icons } from '@/components/ui/icon';
import { MoveButtons } from '@/components/ui/move-buttons';
import { Radius, Spacing } from '@/constants/theme';
import { maxExerciseNotesLength } from '@/domain/routine-rules';
import { canAddSessionSet, canRemoveSessionSet } from '@/domain/session-editing';
import type { SessionExercise, SetKind, WorkoutSet } from '@/domain/workout-session';
import { useTheme } from '@/hooks/use-theme';

type SessionExerciseEditorProps = {
  exercise: SessionExercise;
  /** Already translated, for accessibility labels. */
  exerciseName: string;
  onAddSet: (kind: SetKind) => void;
  onRemoveSet: (set: WorkoutSet) => void;
  onRemoveExercise: () => void;
  /** Saves the details; resolves to false when it was refused (the error is already shown). */
  onSaveNotes: (notes: string) => Promise<boolean>;
  /** Missing when the exercise is already first. */
  onMoveUp?: () => void;
  /** Missing when the exercise is already last. */
  onMoveDown?: () => void;
  onDone: () => void;
};

/** Edit mode of an exercise: its details, add or remove sets for today, or drop the exercise. */
export function SessionExerciseEditor({
  exercise,
  exerciseName,
  onAddSet,
  onRemoveSet,
  onRemoveExercise,
  onSaveNotes,
  onMoveUp,
  onMoveDown,
  onDone,
}: SessionExerciseEditorProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [notes, setNotes] = useState(exercise.notes ?? '');

  async function finishEditing() {
    if (notes.trim() !== (exercise.notes ?? '') && !(await onSaveNotes(notes))) {
      return;
    }
    onDone();
  }

  // Numbers restart for each kind: C1, C2… and 1, 2, 3…
  const numbers = exercise.sets.map(
    (set, index) =>
      exercise.sets.slice(0, index + 1).filter((candidate) => candidate.kind === set.kind).length,
  );

  return (
    <View style={styles.container}>
      <View style={styles.notesHeader}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t('planning.notes')}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('planning.notesCounter', { count: notes.length, max: maxExerciseNotesLength })}
        </ThemedText>
      </View>
      <TextInput
        value={notes}
        onChangeText={setNotes}
        placeholder={t('planning.notesPlaceholder')}
        placeholderTextColor={theme.textSecondary}
        accessibilityLabel={t('planning.notesLabel', { name: exerciseName })}
        accessibilityHint={t('train.notesEditHint')}
        multiline
        inputAccessoryViewID={keyboardDoneBarId}
        maxLength={maxExerciseNotesLength}
        textAlignVertical="top"
        style={[
          styles.notesInput,
          { color: theme.text, backgroundColor: theme.backgroundSelected },
        ]}
      />

      {exercise.sets.map((set, index) => (
        <EditableSetRow
          key={set.id}
          set={set}
          number={numbers[index]}
          canRemove={canRemoveSessionSet(exercise, set) === null}
          onRemove={() => onRemoveSet(set)}
        />
      ))}

      <View style={styles.addRow}>
        {canAddSessionSet(exercise, 'working') && (
          <Button
            variant="outline"
            label={t('planning.addWorkingSet')}
            icon={<Icon name={Icons.plus} size={16} color="accent" />}
            accessibilityLabel={t('planning.addWorkingSetLabel')}
            onPress={() => onAddSet('working')}
          />
        )}
        {canAddSessionSet(exercise, 'warmup') && (
          <Button
            variant="outline"
            label={t('planning.addWarmupSet')}
            icon={<Icon name={Icons.plus} size={16} color="accent" />}
            accessibilityLabel={t('planning.addWarmupSetLabel')}
            onPress={() => onAddSet('warmup')}
          />
        )}
      </View>

      <View style={styles.moveRow}>
        <ThemedText type="small" themeColor="textSecondary">
          {t('train.order')}
        </ThemedText>
        <MoveButtons
          itemName={exerciseName}
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
          direction="horizontal"
        />
      </View>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('planning.removeExercise', { name: exerciseName })}
          onPress={onRemoveExercise}
          style={styles.removeExercise}>
          <Icon name={Icons.trash} size={18} color="danger" />
          <ThemedText type="smallBold" themeColor="danger">
            {t('train.removeExercise')}
          </ThemedText>
        </Pressable>
        <Button label={t('train.doneEditing')} onPress={() => void finishEditing()} />
      </View>
    </View>
  );
}

type EditableSetRowProps = {
  set: WorkoutSet;
  number: number;
  canRemove: boolean;
  onRemove: () => void;
};

function EditableSetRow({ set, number, canRemove, onRemove }: EditableSetRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const isWarmup = set.kind === 'warmup';
  const isCompleted = set.status === 'completed';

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
      {isCompleted && (
        <View style={styles.done}>
          <Icon name={Icons.check} size={14} color="accent" />
          <ThemedText type="small" themeColor="accent">
            {t('train.setLogged')}
          </ThemedText>
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isWarmup
            ? t('planning.removeWarmupSet', { number })
            : t('planning.removeWorkingSet', { number })
        }
        accessibilityHint={
          canRemove ? undefined : isCompleted ? t('train.loggedSetHint') : t('planning.lastSetHint')
        }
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
  container: { gap: Spacing.two },
  notesHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  notesInput: { minHeight: 80, borderRadius: Radius.medium, padding: 12, fontSize: 16 },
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
  done: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  trashButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  addRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  moveRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  removeExercise: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
  },
});
