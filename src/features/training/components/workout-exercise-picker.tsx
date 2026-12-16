import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Radius } from '@/constants/theme';
import type { Exercise } from '@/domain/exercise';
import { ExerciseBrowser } from '@/features/exercises/components/exercise-browser';
import { ExerciseFormModal } from '@/features/exercises/components/exercise-form-modal';
import { useExerciseCatalog } from '@/features/exercises/hooks/use-exercise-catalog';
import { useTheme } from '@/hooks/use-theme';

type WorkoutExercisePickerProps = {
  /** Exercises already in today's workout: they are not offered again. */
  excludedIds: ReadonlySet<string>;
  onPick: (exercise: Exercise) => void;
  onClose: () => void;
};

/** Full-screen exercise list to add one more exercise to today's workout. */
export function WorkoutExercisePicker({
  excludedIds,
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
            exercises={catalog.exercises.filter((exercise) => !excludedIds.has(exercise.id))}
            showSearch
            onCreateExercise={() => setIsCreating(true)}
            onPressExercise={onPick}
            getAccessibilityLabel={(_, exerciseName) =>
              t('planning.addExerciseNamed', { name: exerciseName })
            }
            renderTrailing={() => (
              <View style={[styles.addCircle, { backgroundColor: theme.accent }]}>
                <Icon name={Icons.plus} size={18} color="textOnAccent" />
              </View>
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
  addCircle: {
    width: 32,
    height: 32,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
