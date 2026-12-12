import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ActiveWorkout } from '../components/active-workout';
import { RestTimer } from '../components/rest-timer';
import { RoutinePicker } from '../components/routine-picker';
import { useWorkoutSession } from '../hooks/use-workout-session';

export default function TrainScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { state, rest, start, logSet, adjustRest, skipRest, finish, reload } = useWorkoutSession();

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
          <RoutinePicker routines={state.routines} onStart={(routine) => void start(routine)} />
        );
      case 'active':
        return (
          <>
            {rest && (
              <RestTimer
                key={rest.setId}
                rest={rest}
                onAdjust={adjustRest}
                onSkip={() => void skipRest()}
              />
            )}
            <ActiveWorkout
              session={state.session}
              onLogSet={logSet}
              onFinish={() => void finish()}
            />
          </>
        );
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {state.status !== 'active' && (
          <ThemedText type="subtitle" style={styles.title}>
            {t('screens.train')}
          </ThemedText>
        )}
        {renderContent()}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  title: { paddingVertical: Spacing.three },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
});
