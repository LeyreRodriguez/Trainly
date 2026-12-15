import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import type { Exercise } from '@/domain/exercise';
import { useTheme } from '@/hooks/use-theme';

import { ActiveWorkout } from '../components/active-workout';
import { ExerciseLibrary } from '../components/exercise-library';
import { RestTimer } from '../components/rest-timer';
import { RoutinePicker } from '../components/routine-picker';
import { WorkoutExercisePicker } from '../components/workout-exercise-picker';
import { useWorkoutSession } from '../hooks/use-workout-session';

export default function TrainScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const {
    state,
    rest,
    start,
    logSet,
    adjustRest,
    skipRest,
    addSet,
    removeSet,
    addExercise,
    removeExercise,
    finish,
    reload,
  } = useWorkoutSession();
  const [tab, setTab] = useState<'routines' | 'exercises'>('routines');
  const [isAddingExercise, setIsAddingExercise] = useState(false);
  const closePicker = useCallback(() => setIsAddingExercise(false), []);

  async function handlePickExercise(exercise: Exercise) {
    setIsAddingExercise(false);
    const error = await addExercise(exercise);
    if (error) {
      Alert.alert(t('train.editErrorTitle'), t(`train.editErrors.${error}`));
    }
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
              <RoutinePicker routines={state.routines} onStart={(routine) => void start(routine)} />
            ) : (
              <ExerciseLibrary />
            )}
          </View>
        );
      case 'active':
        if (isAddingExercise) {
          return (
            <WorkoutExercisePicker
              excludedIds={new Set(state.session.exercises.map((exercise) => exercise.exerciseId))}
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
            onAddSet={addSet}
            onRemoveSet={removeSet}
            onRemoveExercise={removeExercise}
            onAddExercise={() => setIsAddingExercise(true)}
            onFinish={() => void finish()}
          />
        );
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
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
