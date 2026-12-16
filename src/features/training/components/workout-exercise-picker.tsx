import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ScreenHeader } from '@/components/ui/screen-header';
import type { Exercise } from '@/domain/exercise';
import { AddExerciseButton, addLabel } from '@/features/exercises/components/add-exercise-button';
import { ExerciseBrowser } from '@/features/exercises/components/exercise-browser';
import { ExerciseFormModal } from '@/features/exercises/components/exercise-form-modal';
import { useExerciseCatalog } from '@/features/exercises/hooks/use-exercise-catalog';
import { useTheme } from '@/hooks/use-theme';

type WorkoutExercisePickerProps = {
  /** How many times each exercise is already in today's workout (it can be added again). */
  addedCounts: ReadonlyMap<string, number>;
  onPick: (exercise: Exercise) => void;
  onClose: () => void;
};

/** Full-screen exercise list to add one more exercise to today's workout. */
export function WorkoutExercisePicker({
  addedCounts,
  onPick,
  onClose,
}: WorkoutExercisePickerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const catalog = useExerciseCatalog();
  const [isCreating, setIsCreating] = useState(false);

  // Android back button closes the picker instead of leaving the screen.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [onClose]);

  function renderBody() {
    switch (catalog.status) {
      case 'loading':
        return <ActivityIndicator color={theme.accent} style={styles.centered} />;
      case 'error':
        return (
          <View style={styles.centered}>
            <ThemedText>{t('train.loadError')}</ThemedText>
          </View>
        );
      case 'success':
        return (
          <ExerciseBrowser
            exercises={catalog.exercises}
            showSearch
            onCreateExercise={() => setIsCreating(true)}
            onPressExercise={onPick}
            getAccessibilityLabel={(exercise, exerciseName) =>
              addLabel(exerciseName, addedCounts.get(exercise.id) ?? 0, t)
            }
            renderTrailing={(exercise) => (
              <AddExerciseButton count={addedCounts.get(exercise.id) ?? 0} />
            )}
          />
        );
    }
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title={t('train.addExercise')} onBack={onClose} />
      {renderBody()}
      <ExerciseFormModal
        visible={isCreating}
        existing={catalog.status === 'success' ? catalog.exercises : []}
        onClose={() => setIsCreating(false)}
        onSaved={(exercise) => {
          setIsCreating(false);
          onPick(exercise);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
