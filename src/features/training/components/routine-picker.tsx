import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { CoverImage } from '@/components/ui/cover-image';
import { routineCoverImages } from '@/components/ui/cover-images';
import { Icon, Icons } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { BottomTabInset, Spacing } from '@/constants/theme';
import type { Routine } from '@/domain/routine';

import { useRoutineCovers } from '@/features/exercises/hooks/use-routine-covers';

type RoutinePickerProps = {
  routines: Routine[];
  onStart: (routine: Routine) => void;
};

export function RoutinePicker({ routines, onStart }: RoutinePickerProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const coverFor = useRoutineCovers();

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
      contentContainerStyle={styles.list}
      ListFooterComponent={createButton}
      renderItem={({ item }) => (
        <ListRow
          title={item.name}
          subtitle={t('planning.exerciseCount', { count: item.exercises.length })}
          leading={<CoverImage source={routineCoverImages[coverFor(item)]} />}
          accessibilityLabel={`${t('train.start')} ${item.name}`}
          onPress={() => onStart(item)}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  list: { gap: Spacing.two, paddingBottom: BottomTabInset + Spacing.four },
});
