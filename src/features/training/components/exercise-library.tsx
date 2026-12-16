import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import type { Exercise } from '@/domain/exercise';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';

import { ExerciseBrowser } from '@/features/exercises/components/exercise-browser';
import { ExerciseDetailModal } from '@/features/exercises/components/exercise-detail-modal';
import { ExerciseFormModal } from '@/features/exercises/components/exercise-form-modal';
import { useExerciseCatalog } from '@/features/exercises/hooks/use-exercise-catalog';

/**
 * "Ejercicios" tab: the whole list. Tapping one shows its detail and your records;
 * here you also create your own exercises and edit or archive them.
 */
export function ExerciseLibrary() {
  const { t } = useTranslation();
  const tabBarInset = useTabBarInset();
  const theme = useTheme();
  const catalog = useExerciseCatalog();
  // undefined = closed, null = creating, an exercise = editing it.
  const [formExercise, setFormExercise] = useState<Exercise | null | undefined>(undefined);
  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);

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
            contentPaddingBottom={tabBarInset + Spacing.four}
            onCreateExercise={() => setFormExercise(null)}
            onPressExercise={setDetailExercise}
            getAccessibilityLabel={(_, name) => t('exerciseDetail.open', { name })}
            renderTrailing={() => (
              <Icon name={Icons.chevronRight} size={18} color="textSecondary" />
            )}
          />
          <ExerciseDetailModal
            exercise={detailExercise}
            onClose={() => setDetailExercise(null)}
            onEdit={(exercise) => {
              setDetailExercise(null);
              setFormExercise(exercise);
            }}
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
