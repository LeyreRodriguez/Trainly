import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import type { CompletedWorkoutSet, WorkoutSession, WorkoutSet } from '@/domain/workout-session';
import type { SetInput } from '@/domain/workout-session-rules';
import { useTheme } from '@/hooks/use-theme';
import { formatExerciseName } from '@/lib/i18n/exercise-name';

import type { LogSetError } from '../hooks/use-workout-session';
import { SetRow } from './set-row';

type ActiveWorkoutProps = {
  session: WorkoutSession;
  onLogSet: (
    sessionExerciseId: string,
    set: WorkoutSet,
    input: SetInput,
  ) => Promise<LogSetError | null>;
  onFinish: () => void;
};

/** Last completed set of the same kind before the given position, used to prefill values. */
function findPreviousCompletedSet(sets: WorkoutSet[], index: number): CompletedWorkoutSet | null {
  for (let previous = index - 1; previous >= 0; previous--) {
    const candidate = sets[previous];
    if (candidate.status === 'completed' && candidate.kind === sets[index].kind) {
      return candidate;
    }
  }
  return null;
}

export function ActiveWorkout({ session, onLogSet, onFinish }: ActiveWorkoutProps) {
  const { t } = useTranslation();
  const theme = useTheme();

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
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <ThemedText type="subtitle">{session.routineName}</ThemedText>

      {session.exercises.map((exercise) => {
        const workingSets = exercise.sets.filter((set) => set.kind === 'working');
        const done = workingSets.filter((set) => set.status === 'completed').length;

        return (
          <ThemedView key={exercise.id} type="backgroundElement" style={styles.card}>
            <ThemedText type="smallBold">{formatExerciseName(exercise.exerciseName, t)}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('train.setsDone', { done, total: workingSets.length })}
            </ThemedText>

            {exercise.sets.map((set, index) => {
              const workingNumber = exercise.sets
                .slice(0, index + 1)
                .filter((candidate) => candidate.kind === 'working').length;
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
          </ThemedView>
        );
      })}

      <Pressable
        accessibilityRole="button"
        onPress={confirmFinish}
        style={[styles.finishButton, { backgroundColor: theme.accent }]}>
        <ThemedText type="smallBold" themeColor="textOnAccent">
          {t('train.finish')}
        </ThemedText>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three, paddingBottom: BottomTabInset + Spacing.four },
  card: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.three },
  finishButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Spacing.three,
  },
});
