import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { BottomTabInset, Spacing } from '@/constants/theme';
import type { Exercise } from '@/domain/exercise';
import { useTheme } from '@/hooks/use-theme';

import { ExerciseBrowser } from '@/features/exercises/components/exercise-browser';
import { ExerciseFormModal } from '@/features/exercises/components/exercise-form-modal';
import { useExerciseCatalog } from '@/features/exercises/hooks/use-exercise-catalog';

/** "Ejercicios" tab: the whole list. Here you create your own and edit or archive them. */
export function ExerciseLibrary() {
  const { t } = useTranslation();
  const theme = useTheme();
  const catalog = useExerciseCatalog();
  // undefined = closed, null = creating, an exercise = editing it.
  const [formExercise, setFormExercise] = useState<Exercise | null | undefined>(undefined);

  async function closeAndReload() {
    setFormExercise(undefined);
    await catalog.reload();
  }

  switch (catalog.status) {
    case 'loading':
      return <ActivityIndicator color={theme.accent} style={styles.centered} />;
    case 'error':
      return <ThemedText style={styles.centered}>{t('train.loadError')}</ThemedText>;
    case 'success':
      return (
        <>
          <ExerciseBrowser
            exercises={catalog.exercises}
            showSearch
            contentPaddingBottom={BottomTabInset + Spacing.four}
            onCreateExercise={() => setFormExercise(null)}
            onPressExercise={(exercise) => {
              if (exercise.name.kind === 'custom') {
                setFormExercise(exercise);
              }
            }}
            getAccessibilityLabel={(exercise, name) =>
              exercise.name.kind === 'custom' ? t('customExercise.editNamed', { name }) : name
            }
            renderTrailing={(exercise) =>
              exercise.name.kind === 'custom' ? (
                <Icon name={Icons.pencil} size={18} color="textSecondary" />
              ) : null
            }
          />
          <ExerciseFormModal
            visible={formExercise !== undefined}
            exercise={formExercise}
            existing={catalog.exercises}
            onClose={() => setFormExercise(undefined)}
            onSaved={() => void closeAndReload()}
            onArchived={() => void closeAndReload()}
          />
        </>
      );
  }
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
