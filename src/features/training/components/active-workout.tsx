import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  LayoutAnimation,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, Icons } from '@/components/ui/icon';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { canRemoveSessionExercise } from '@/domain/session-editing';
import type { MoveDirection } from '@/domain/reorder';
import {
  type CompletedWorkoutSet,
  isWeightSet,
  type SessionExercise,
  type SetKind,
  type WorkoutSession,
  type WorkoutSet,
} from '@/domain/workout-session';
import type { SetInput } from '@/domain/workout-session-rules';
import { ExerciseThumbnail } from '@/features/exercises/components/exercise-thumbnail';
import { formatDuration } from '@/lib/format/duration';
import { formatExerciseName } from '@/lib/i18n/exercise-name';

import type { EditWorkoutError, LogSetError } from '../hooks/use-workout-session';
import { DurationSetRow } from './duration-set-row';
import { ExerciseNotes } from './exercise-notes';
import { SessionExerciseEditor } from './session-exercise-editor';
import { SessionHeader } from './session-header';
import { setColumns, SetRow } from './set-row';
import { useWeightUnit } from '@/features/profile/profile-context';

type ActiveWorkoutProps = {
  session: WorkoutSession;
  /** Shown above the finish button while a rest is running. */
  restTimer: ReactNode;
  onLogSet: (
    sessionExerciseId: string,
    set: WorkoutSet,
    input: SetInput,
  ) => Promise<LogSetError | null>;
  onLogDuration: (
    sessionExerciseId: string,
    set: WorkoutSet,
    minutes: number,
  ) => Promise<LogSetError | null>;
  onAddSet: (sessionExerciseId: string, kind: SetKind) => Promise<EditWorkoutError | null>;
  onRemoveSet: (sessionExerciseId: string, setId: string) => Promise<EditWorkoutError | null>;
  onRemoveExercise: (sessionExerciseId: string) => Promise<EditWorkoutError | null>;
  onMoveExercise: (
    sessionExerciseId: string,
    direction: MoveDirection,
  ) => Promise<EditWorkoutError | null>;
  /** Opens the exercise picker. */
  onAddExercise: () => void;
  onFinish: () => void;
  onDiscard: () => void;
};

/** Last completed set of the same kind before the given position, used to prefill values. */
function findPreviousCompletedSet(sets: WorkoutSet[], index: number): CompletedWorkoutSet | null {
  for (let previous = index - 1; previous >= 0; previous--) {
    const candidate = sets[previous];
    if (isWeightSet(candidate) && candidate.kind === sets[index].kind) {
      return candidate;
    }
  }
  return null;
}

export function ActiveWorkout({
  session,
  restTimer,
  onLogSet,
  onLogDuration,
  onAddSet,
  onRemoveSet,
  onRemoveExercise,
  onMoveExercise,
  onAddExercise,
  onFinish,
  onDiscard,
}: ActiveWorkoutProps) {
  const { t } = useTranslation();
  const weightUnit = useWeightUnit();
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(new Set());
  /** The exercise whose sets are being edited, if any. */
  const [editingId, setEditingId] = useState<string | null>(null);

  /** Shows why a change was refused. Returns true when there was no error. */
  function handleEditResult(error: EditWorkoutError | null): boolean {
    if (error) {
      Alert.alert(t('train.editErrorTitle'), t(`train.editErrors.${error}`));
    }
    return error === null;
  }

  function confirmRemoveExercise(exercise: SessionExercise, exerciseName: string) {
    const blocked = canRemoveSessionExercise(session, exercise);
    if (blocked) {
      handleEditResult(blocked);
      return;
    }
    Alert.alert(
      t('train.removeExerciseConfirmTitle', { name: exerciseName }),
      t('train.removeExerciseConfirmMessage'),
      [
        { text: t('planning.cancel'), style: 'cancel' },
        {
          text: t('train.removeExercise'),
          style: 'destructive',
          onPress: async () => {
            if (handleEditResult(await onRemoveExercise(exercise.id))) {
              setEditingId(null);
            }
          },
        },
      ],
    );
  }

  function toggleCollapsed(sessionExerciseId: string) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (!next.delete(sessionExerciseId)) {
        next.add(sessionExerciseId);
      }
      return next;
    });
  }

  function confirmDiscard() {
    Alert.alert(t('train.discardConfirmTitle'), t('train.discardConfirmMessage'), [
      { text: t('train.keepTraining'), style: 'cancel' },
      { text: t('train.confirmDiscard'), style: 'destructive', onPress: onDiscard },
    ]);
  }

  function confirmFinish() {
    const pendingSets = session.exercises
      .flatMap((exercise) => exercise.sets)
      .filter((set) => set.kind === 'working' && set.status === 'pending').length;
    Alert.alert(
      t('train.finishConfirmTitle'),
      pendingSets > 0
        ? t('train.finishConfirmPending', { count: pendingSets })
        : t('train.finishConfirmNone'),
      [
        { text: t('train.keepTraining'), style: 'cancel' },
        { text: t('train.confirmFinish'), style: 'destructive', onPress: onFinish },
      ],
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <SessionHeader session={session} />

        {session.exercises.map((exercise, exerciseIndex) => {
          const workingSets = exercise.sets.filter((set) => set.kind === 'working');
          const done = workingSets.filter((set) => set.status === 'completed').length;
          const exerciseName = formatExerciseName(exercise.exerciseName, t);
          const isCollapsed = collapsedIds.has(exercise.id);
          const isEditing = editingId === exercise.id && !isCollapsed;
          const isCardio = exercise.tracking === 'duration';
          const targetMinutes = Math.round((exercise.targetDurationSeconds ?? 0) / 60);

          return (
            <Card key={exercise.id} style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={exerciseName}
                accessibilityHint={t(isCollapsed ? 'train.expandHint' : 'train.collapseHint')}
                accessibilityState={{ expanded: !isCollapsed }}
                onPress={() => toggleCollapsed(exercise.id)}
                style={styles.exerciseHeader}>
                <ExerciseThumbnail size={56} />
                <View style={styles.exerciseTexts}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {exerciseName}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {isCardio
                      ? t('train.targetDuration', { minutes: targetMinutes })
                      : t('train.target', {
                          min: exercise.targetRepsMin,
                          max: exercise.targetRepsMax,
                          rest: formatDuration(exercise.targetRestSeconds),
                        })}
                  </ThemedText>
                </View>
                <ThemedText
                  type="smallBold"
                  themeColor={done === workingSets.length ? 'accent' : 'textSecondary'}>
                  {t('train.setsDone', { done, total: workingSets.length })}
                </ThemedText>
                <Icon
                  name={isCollapsed ? Icons.chevronRight : Icons.chevronDown}
                  color="textSecondary"
                />
              </Pressable>
              {exercise.notes !== null && (
                <ExerciseNotes notes={exercise.notes} isCollapsed={isCollapsed} />
              )}
              {/* Hidden instead of unmounted, so values typed but not logged yet are kept. */}
              <View style={[styles.sets, (isCollapsed || isEditing) && styles.hidden]}>
                <View style={styles.tableHeader} importantForAccessibility="no-hide-descendants">
                  <ColumnTitle style={setColumns.set}>{t('set.setColumn')}</ColumnTitle>
                  {isCardio ? (
                    <ColumnTitle style={setColumns.value}>{t('set.minutes')}</ColumnTitle>
                  ) : (
                    <>
                      <ColumnTitle style={setColumns.value}>{weightUnit}</ColumnTitle>
                      <ColumnTitle style={setColumns.value}>{t('set.reps')}</ColumnTitle>
                      <ColumnTitle style={setColumns.rpe}>RPE</ColumnTitle>
                    </>
                  )}
                  <View style={setColumns.check}>
                    <Icon name={Icons.check} size={14} color="textSecondary" />
                  </View>
                </View>

                {exercise.sets.map((set, index) => {
                  const workingNumber = exercise.sets
                    .slice(0, index + 1)
                    .filter((candidate) => candidate.kind === 'working').length;
                  if (isCardio) {
                    return (
                      <DurationSetRow
                        key={set.id}
                        set={set}
                        label={String(workingNumber)}
                        targetMinutes={targetMinutes}
                        onLog={(minutes) => onLogDuration(exercise.id, set, minutes)}
                      />
                    );
                  }
                  return (
                    <SetRow
                      key={set.id}
                      set={set}
                      label={set.kind === 'warmup' ? t('set.warmupShort') : String(workingNumber)}
                      previousSet={findPreviousCompletedSet(exercise.sets, index)}
                      onLog={(input) => onLogSet(exercise.id, set, input)}
                    />
                  );
                })}

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('train.editSetsLabel', { name: exerciseName })}
                  onPress={() => setEditingId(exercise.id)}
                  style={styles.editButton}>
                  <Icon name={Icons.pencil} size={16} color="textSecondary" />
                  <ThemedText type="small" themeColor="textSecondary">
                    {t('train.editSets')}
                  </ThemedText>
                </Pressable>
              </View>

              {isEditing && (
                <SessionExerciseEditor
                  exercise={exercise}
                  exerciseName={exerciseName}
                  onAddSet={async (kind) => handleEditResult(await onAddSet(exercise.id, kind))}
                  onRemoveSet={async (set) =>
                    handleEditResult(await onRemoveSet(exercise.id, set.id))
                  }
                  onRemoveExercise={() => confirmRemoveExercise(exercise, exerciseName)}
                  onMoveUp={
                    exerciseIndex > 0
                      ? async () => handleEditResult(await onMoveExercise(exercise.id, -1))
                      : undefined
                  }
                  onMoveDown={
                    exerciseIndex < session.exercises.length - 1
                      ? async () => handleEditResult(await onMoveExercise(exercise.id, 1))
                      : undefined
                  }
                  onDone={() => setEditingId(null)}
                />
              )}
            </Card>
          );
        })}

        <Button
          variant="outline"
          label={t('train.addExercise')}
          icon={<Icon name={Icons.plus} size={18} color="accent" />}
          onPress={onAddExercise}
        />
      </ScrollView>

      <View style={styles.footer}>
        {restTimer}
        <Button
          fullWidth
          label={t('train.finish')}
          icon={<Icon name={Icons.checkCircle} size={18} color="textOnAccent" />}
          onPress={confirmFinish}
        />
        <Pressable accessibilityRole="button" onPress={confirmDiscard} style={styles.discardButton}>
          <ThemedText type="smallBold" themeColor="danger">
            {t('train.discard')}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

function ColumnTitle({ children, style }: { children: string; style: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.columnTitle}>
        {children}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { gap: Spacing.three, paddingBottom: Spacing.four },
  card: { padding: 12, gap: Spacing.two },
  exerciseHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sets: { gap: Spacing.two },
  hidden: { display: 'none' },
  exerciseTexts: { flex: 1, gap: 2 },
  tableHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.one,
    minHeight: 44,
  },
  discardButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  columnTitle: { textAlign: 'center', textTransform: 'uppercase', fontSize: 12 },
  footer: {
    gap: Spacing.one,
    paddingTop: Spacing.one,
    paddingBottom: BottomTabInset + Spacing.one,
  },
});
