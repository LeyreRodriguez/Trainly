import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import type { Routine } from '@/domain/routine';
import { useTheme } from '@/hooks/use-theme';

type RoutinePickerProps = {
  routines: Routine[];
  onStart: (routine: Routine) => void;
};

export function RoutinePicker({ routines, onStart }: RoutinePickerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();

  if (routines.length === 0) {
    return (
      <View style={styles.centered}>
        <ThemedText type="smallBold">{t('train.noRoutines')}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('train.noRoutinesHint')}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/planning/new')}
          style={[styles.button, { backgroundColor: theme.accent }]}>
          <ThemedText type="smallBold" themeColor="textOnAccent">
            {t('train.createRoutine')}
          </ThemedText>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      data={routines}
      keyExtractor={(routine) => routine.id}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <ThemedView type="backgroundElement" style={styles.card}>
          <View style={styles.cardText}>
            <ThemedText type="smallBold">{item.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('planning.exerciseCount', { count: item.exercises.length })}
            </ThemedText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('train.start')} ${item.name}`}
            onPress={() => onStart(item)}
            style={[styles.button, { backgroundColor: theme.accent }]}>
            <ThemedText type="smallBold" themeColor="textOnAccent">
              {t('train.start')}
            </ThemedText>
          </Pressable>
        </ThemedView>
      )}
    />
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  list: { gap: Spacing.two, paddingBottom: BottomTabInset + Spacing.four },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.three,
  },
  cardText: { flex: 1, gap: Spacing.one },
  button: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
});
