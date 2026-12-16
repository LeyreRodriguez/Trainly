import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import type { Exercise } from '@/domain/exercise';
import type { Routine } from '@/domain/routine';
import type { RoutineChanges } from '@/domain/routine-from-session';
import { useTheme } from '@/hooks/use-theme';
import { formatDuration } from '@/lib/format/duration';
import { formatExerciseLabel } from '@/lib/i18n/exercise-name';

import { ActiveWorkout } from '../components/active-workout';
import { ExerciseLibrary } from '../components/exercise-library';
import { RestTimer } from '../components/rest-timer';
import { RoutinePicker } from '../components/routine-picker';
import { countByExercise } from '@/features/exercises/components/add-exercise-button';

import { WorkoutExercisePicker } from '../components/workout-exercise-picker';
import { type RoutineUpdateOffer, useWorkoutSession } from '../hooks/use-workout-session';

/** One line per change, e.g. "+1 ejercicio" or "Sentadilla: +2 series". */
function describeRoutineChanges(changes: RoutineChanges, t: TFunction): string {
  const lines: string[] = [];
  if (changes.addedExercises > 0) {
    lines.push(t('train.routineChanges.added', { count: changes.addedExercises }));
  }
  if (changes.removedExercises > 0) {
    lines.push(t('train.routineChanges.removed', { count: changes.removedExercises }));
  }
  if (changes.reordered) {
    lines.push(t('train.routineChanges.reordered'));
  }
  for (const change of changes.restChanges) {
    lines.push(
      t('train.routineChanges.rest', {
        name: formatExerciseLabel(change.exerciseId, change.exerciseName, t),
        from: formatDuration(change.fromSeconds),
        to: formatDuration(change.toSeconds),
      }),
    );
  }
  for (const change of changes.notesChanges) {
    lines.push(
      t('train.routineChanges.notes', {
        name: formatExerciseLabel(change.exerciseId, change.exerciseName, t),
      }),
    );
  }
  for (const change of changes.setChanges) {
    const parts: string[] = [];
    if (change.workingDelta !== 0) {
      parts.push(
        t('train.routineChanges.workingSets', {
          count: Math.abs(change.workingDelta),
          sign: change.workingDelta > 0 ? '+' : '−',
        }),
      );
    }
    if (change.warmupDelta !== 0) {
      parts.push(
        t('train.routineChanges.warmupSets', {
          count: Math.abs(change.warmupDelta),
          sign: change.warmupDelta > 0 ? '+' : '−',
        }),
      );
    }
    lines.push(
      `${formatExerciseLabel(change.exerciseId, change.exerciseName, t)}: ${parts.join(', ')}`,
    );
  }
  return lines.join('\n');
}

export default function TrainScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const {
    state,
    rest,
    start,
    deleteRoutine,
    logSet,
    logDuration,
    adjustRest,
    skipRest,
    addSet,
    removeSet,
    addExercise,
    removeExercise,
    moveExercise,
    changeRest,
    changeNotes,
    finish,
    discard,
    saveToRoutine,
    reload,
  } = useWorkoutSession();
  const [tab, setTab] = useState<'routines' | 'exercises'>('routines');
  const router = useRouter();
  // Set by Inicio and the calendar to start a routine straight away.
  const { startRoutineId } = useLocalSearchParams<{ startRoutineId?: string }>();

  const handledStartRef = useRef<string | null>(null);

  useEffect(() => {
    if (!startRoutineId) {
      handledStartRef.current = null;
      return;
    }
    if (state.status === 'loading' || handledStartRef.current === startRoutineId) {
      return;
    }
    handledStartRef.current = startRoutineId;
    // Clear it first so it runs once. With a workout in progress, that one stays open.
    router.setParams({ startRoutineId: undefined });
    if (state.status === 'idle') {
      const routine = state.routines.find((candidate) => candidate.id === startRoutineId);
      if (routine) {
        void start(routine);
      }
    }
  }, [startRoutineId, state, router, start]);
  const [isAddingExercise, setIsAddingExercise] = useState(false);
  const closePicker = useCallback(() => setIsAddingExercise(false), []);

  async function handlePickExercise(exercise: Exercise) {
    setIsAddingExercise(false);
    const error = await addExercise(exercise);
    if (error) {
      Alert.alert(t('train.editErrorTitle'), t(`train.editErrors.${error}`));
    }
  }

  async function handleDeleteRoutine(routine: Routine) {
    if (!(await deleteRoutine(routine))) {
      Alert.alert(t('planning.deleteFailed'));
    }
  }

  async function handleFinish() {
    const offer = await finish();
    if (offer) {
      askToSaveInRoutine(offer);
    }
  }

  function askToSaveInRoutine(offer: RoutineUpdateOffer) {
    Alert.alert(
      t('train.saveToRoutineTitle', { name: offer.routine.name }),
      describeRoutineChanges(offer.changes, t),
      [
        { text: t('train.onlyToday'), style: 'cancel' },
        {
          text: t('train.saveToRoutine'),
          onPress: async () => {
            if (!(await saveToRoutine(offer))) {
              Alert.alert(t('train.saveToRoutineFailed'));
            }
          },
        },
      ],
    );
  }

  function renderContent() {
    switch (state.status) {
      case 'loading':
        return <ActivityIndicator color={theme.accent} style={styles.centered} />;
      case 'error':
        return (
          <View style={styles.centered}>
            <ThemedText>{t('train.loadError')}</ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={() => void reload()}
              style={styles.retry}>
              <ThemedText type="smallBold" themeColor="accent">
                {t('train.retry')}
              </ThemedText>
            </Pressable>
          </View>
        );
      case 'idle':
        return (
          <View style={styles.idle}>
            <SegmentedControl
              options={[
                { value: 'routines', label: t('train.myRoutines') },
                { value: 'exercises', label: t('train.exercises') },
              ]}
              value={tab}
              onChange={setTab}
            />
            {tab === 'routines' ? (
              <RoutinePicker
                routines={state.routines}
                onStart={(routine) => void start(routine)}
                onDelete={(routine) => void handleDeleteRoutine(routine)}
              />
            ) : (
              <ExerciseLibrary />
            )}
          </View>
        );
      case 'active':
        if (isAddingExercise) {
          return (
            <WorkoutExercisePicker
              addedCounts={countByExercise(state.session.exercises)}
              onPick={(exercise) => void handlePickExercise(exercise)}
              onClose={closePicker}
            />
          );
        }
        return (
          <ActiveWorkout
            session={state.session}
            restTimer={
              rest && (
                <RestTimer
                  key={rest.setId}
                  rest={rest}
                  onAdjust={adjustRest}
                  onSkip={() => void skipRest()}
                />
              )
            }
            onLogSet={logSet}
            onLogDuration={logDuration}
            onAddSet={addSet}
            onRemoveSet={removeSet}
            onRemoveExercise={removeExercise}
            onMoveExercise={moveExercise}
            onChangeRest={changeRest}
            onChangeNotes={changeNotes}
            onAddExercise={() => setIsAddingExercise(true)}
            onFinish={() => void handleFinish()}
            onDiscard={() => void discard()}
          />
        );
    }
  }

  return (
    <ThemedView style={styles.container}>
      {/* Like the other tabs: no bottom edge, so content runs to the bottom of the screen
          behind the tab bar (lists add useTabBarInset) instead of leaving an empty band. */}
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {state.status !== 'active' && <ScreenHeader title={t('screens.train')} />}
        {renderContent()}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  idle: { flex: 1, gap: Spacing.three },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
});
