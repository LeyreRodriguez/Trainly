import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CoverImage } from '@/components/ui/cover-image';
import { routineCoverImages } from '@/components/ui/cover-images';
import { Icon, Icons } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { HeaderIconButton, ScreenHeader } from '@/components/ui/screen-header';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useRoutineCovers } from '@/features/exercises/hooks/use-routine-covers';
import { useTheme } from '@/hooks/use-theme';

import { type RoutinesState, useRoutines } from '../hooks/use-routines';

export default function PlanningScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const state = useRoutines();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader
          title={t('screens.planning')}
          action={
            <HeaderIconButton
              accessibilityLabel={t('planning.newRoutine')}
              icon={<Icon name={Icons.plus} size={22} color="accent" />}
              onPress={() => router.push('/planning/new')}
            />
          }
        />
        <RoutineListContent state={state} />
      </SafeAreaView>
    </ThemedView>
  );
}

function RoutineListContent({ state }: { state: RoutinesState }) {
  const coverFor = useRoutineCovers();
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
            <ListRow
              title={item.name}
              subtitle={t('planning.exerciseCount', { count: item.exercises.length })}
              leading={<CoverImage source={routineCoverImages[coverFor(item)]} />}
            />
          )}
        />
      );
  }
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  list: { gap: Spacing.two, paddingBottom: BottomTabInset + Spacing.four },
});
