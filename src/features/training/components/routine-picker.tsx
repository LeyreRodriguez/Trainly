import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { CoverImage } from '@/components/ui/cover-image';
import { routineCoverImages } from '@/components/ui/cover-images';
import { Icon, Icons } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Radius, Spacing } from '@/constants/theme';
import type { Routine } from '@/domain/routine';
import { useRoutineCovers } from '@/features/exercises/hooks/use-routine-covers';
import { useConfirmDeleteRoutine } from '@/features/planning/hooks/use-confirm-delete-routine';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';

type RoutinePickerProps = {
  routines: Routine[];
  onStart: (routine: Routine) => void;
  /** Called after the user confirms. */
  onDelete: (routine: Routine) => void;
};

export function RoutinePicker({ routines, onStart, onDelete }: RoutinePickerProps) {
  const { t } = useTranslation();
  const tabBarInset = useTabBarInset();
  const theme = useTheme();
  const router = useRouter();
  const coverFor = useRoutineCovers();

  const confirmDeleteRoutine = useConfirmDeleteRoutine();

  const createButton = (
    <Button
      variant="outline"
      fullWidth
      label={t('train.createRoutine')}
      icon={<Icon name={Icons.plus} size={16} color="accent" />}
      onPress={() => router.push('/planning/new')}
    />
  );

  if (routines.length === 0) {
    return (
      <View style={styles.centered}>
        <ThemedText type="smallBold">{t('train.noRoutines')}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('train.noRoutinesHint')}
        </ThemedText>
        {createButton}
      </View>
    );
  }

  return (
    <FlatList
      data={routines}
      keyExtractor={(routine) => routine.id}
      contentContainerStyle={[styles.list, { paddingBottom: tabBarInset + Spacing.four }]}
      ListFooterComponent={createButton}
      renderItem={({ item }) => (
        <View style={styles.row}>
          <View style={styles.rowMain}>
            <ListRow
              title={item.name}
              subtitle={t('planning.exerciseCount', { count: item.exercises.length })}
              leading={<CoverImage source={routineCoverImages[coverFor(item)]} />}
              accessibilityLabel={`${t('train.start')} ${item.name}`}
              onPress={() => onStart(item)}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('planning.editRoutineNamed', { name: item.name })}
            onPress={() =>
              router.push({ pathname: '/planning/[routineId]', params: { routineId: item.id } })
            }
            style={({ pressed }) => [
              styles.editButton,
              { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
            ]}>
            <Icon name={Icons.pencil} size={18} color="textSecondary" />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('planning.deleteRoutineNamed', { name: item.name })}
            onPress={() => confirmDeleteRoutine(item, () => onDelete(item))}
            style={({ pressed }) => [
              styles.editButton,
              { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
            ]}>
            <Icon name={Icons.trash} size={18} color="danger" />
          </Pressable>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  list: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'stretch', gap: Spacing.two },
  rowMain: { flex: 1 },
  editButton: {
    width: 48,
    borderRadius: Radius.large,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
