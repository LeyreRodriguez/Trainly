import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { useRoutine } from '../hooks/use-routine';
import { RoutineEditor } from './routine-editor-screen';

/** Route /planning/[routineId]: loads the routine and opens it in the editor. */
export default function EditRoutineScreen() {
  const { routineId } = useLocalSearchParams<{ routineId: string }>();
  const { state, reload } = useRoutine(routineId);

  if (state.status === 'ready') {
    return <RoutineEditor routine={state.routine} />;
  }
  return <EditRoutineStatus status={state.status} onRetry={() => void reload()} />;
}

type EditRoutineStatusProps = {
  status: 'loading' | 'error' | 'notFound';
  onRetry: () => void;
};

/** What the screen shows while the routine isn't ready to edit. */
function EditRoutineStatus({ status, onRetry }: EditRoutineStatusProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScreenHeader title={t('planning.editRoutine')} onBack={() => router.back()} />
        <View style={styles.centered}>
          {status === 'loading' && <ActivityIndicator color={theme.accent} />}
          {status === 'notFound' && (
            <ThemedText themeColor="textSecondary">{t('planning.routineNotFound')}</ThemedText>
          )}
          {status === 'error' && (
            <>
              <ThemedText>{t('planning.routineLoadError')}</ThemedText>
              <Button variant="ghost" label={t('train.retry')} onPress={onRetry} />
            </>
          )}
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
});
