import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { type RoutinesState, useRoutines } from '../hooks/use-routines';

export default function PlanningScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const state = useRoutines();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText type="subtitle">{t('screens.planning')}</ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/planning/new')}
            style={[styles.primaryButton, { backgroundColor: theme.accent }]}>
            <ThemedText type="smallBold" themeColor="textOnAccent">
              {t('planning.newRoutine')}
            </ThemedText>
          </Pressable>
        </View>
        <RoutineListContent state={state} />
      </SafeAreaView>
    </ThemedView>
  );
}

function RoutineListContent({ state }: { state: RoutinesState }) {
  const { t } = useTranslation();
  const theme = useTheme();

  switch (state.status) {
    case 'loading':
      return <ActivityIndicator color={theme.accent} style={styles.centered} />;
    case 'error':
      return <ThemedText style={styles.centered}>{t('planning.loadError')}</ThemedText>;
    case 'success':
      if (state.routines.length === 0) {
        return (
          <View style={styles.centered}>
            <ThemedText type="smallBold">{t('planning.empty')}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('planning.emptyHint')}
            </ThemedText>
          </View>
        );
      }
      return (
        <FlatList
          data={state.routines}
          keyExtractor={(routine) => routine.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <ThemedView type="backgroundElement" style={styles.card}>
              <ThemedText type="smallBold">{item.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t('planning.exerciseCount', { count: item.exercises.length })}
              </ThemedText>
            </ThemedView>
          )}
        />
      );
  }
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.three,
  },
  primaryButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  list: { gap: Spacing.two, paddingBottom: BottomTabInset + Spacing.four },
  card: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.one },
});
