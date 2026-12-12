import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ExerciseBrowser } from '@/features/exercises/components/exercise-browser';
import { useExerciseCatalog } from '@/features/exercises/hooks/use-exercise-catalog';

export function ExerciseLibrary() {
  const { t } = useTranslation();
  const theme = useTheme();
  const catalog = useExerciseCatalog();

  switch (catalog.status) {
    case 'loading':
      return <ActivityIndicator color={theme.accent} style={styles.centered} />;
    case 'error':
      return <ThemedText style={styles.centered}>{t('train.loadError')}</ThemedText>;
    case 'success':
      return (
        <ExerciseBrowser
          exercises={catalog.exercises}
          showSearch
          contentPaddingBottom={BottomTabInset + Spacing.four}
        />
      );
  }
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
