import type { ReactNode } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip } from '@/components/ui/chip';
import { Icon, Icons } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Radius, Spacing } from '@/constants/theme';
import { type Equipment, equipmentTypes, type Exercise, type MuscleGroup } from '@/domain/exercise';
import { useTheme } from '@/hooks/use-theme';
import { formatExerciseName } from '@/lib/i18n/exercise-name';

import { ExerciseThumbnail } from './exercise-thumbnail';

type MuscleFilter = MuscleGroup | 'all';

type ExerciseBrowserProps = {
  exercises: Exercise[];
  showSearch?: boolean;
  onPressExercise?: (exercise: Exercise) => void;
  renderTrailing?: (exercise: Exercise) => ReactNode;
  getAccessibilityLabel?: (exercise: Exercise, name: string) => string;
  contentPaddingBottom?: number;
};

/** Lowercase without accents, so "presion" matches "Presión". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Searchable exercise list with muscle-group filters. */
export function ExerciseBrowser({
  exercises,
  showSearch = false,
  onPressExercise,
  renderTrailing,
  getAccessibilityLabel,
  contentPaddingBottom = Spacing.four,
}: ExerciseBrowserProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [filter, setFilter] = useState<MuscleFilter>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<Equipment | 'all'>('all');
  const [query, setQuery] = useState('');

  const groups = [...new Set(exercises.map((exercise) => exercise.primaryMuscleGroup))];
  const filters: MuscleFilter[] = ['all', ...groups];
  const presentEquipment = new Set(exercises.map((exercise) => exercise.equipment));
  const equipmentFilters = equipmentTypes.filter((type) => presentEquipment.has(type));
  const normalizedQuery = normalize(query.trim());
  const visible = exercises
    .map((exercise) => ({ exercise, name: formatExerciseName(exercise.name, t) }))
    .filter(
      ({ exercise, name }) =>
        (filter === 'all' || exercise.primaryMuscleGroup === filter) &&
        (equipmentFilter === 'all' || exercise.equipment === equipmentFilter) &&
        normalize(name).includes(normalizedQuery),
    )
    // Alphabetical in the current language, so a long catalog is easy to scan.
    .sort((first, second) => first.name.localeCompare(second.name, i18n.language));

  return (
    <View style={styles.container}>
      {showSearch && (
        <View style={[styles.search, { backgroundColor: theme.backgroundElement }]}>
          <Icon name={Icons.search} size={18} color="textSecondary" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('planning.searchPlaceholder')}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={t('planning.searchPlaceholder')}
            autoCorrect={false}
            returnKeyType="search"
            style={[styles.searchInput, { color: theme.text }]}
          />
        </View>
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chips}>
        {filters.map((group) => (
          <Chip
            key={group}
            label={t(`muscleGroups.${group}`)}
            selected={filter === group}
            onPress={() => setFilter(group)}
          />
        ))}
      </ScrollView>
      {equipmentFilters.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chips}>
          <Chip
            label={t('equipment.all')}
            accessibilityLabel={t('equipment.allLabel')}
            selected={equipmentFilter === 'all'}
            onPress={() => setEquipmentFilter('all')}
          />
          {equipmentFilters.map((type) => (
            <Chip
              key={type}
              label={t(`equipment.${type}`)}
              accessibilityLabel={t('equipment.filterLabel', { equipment: t(`equipment.${type}`) })}
              selected={equipmentFilter === type}
              onPress={() => setEquipmentFilter(type)}
            />
          ))}
        </ScrollView>
      )}
      <FlatList
        data={visible}
        keyExtractor={({ exercise }) => exercise.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.list, { paddingBottom: contentPaddingBottom }]}
        ListEmptyComponent={
          <ThemedText type="small" themeColor="textSecondary">
            {normalizedQuery ? t('planning.noSearchResults') : t('train.noExercises')}
          </ThemedText>
        }
        renderItem={({ item: { exercise, name } }) => (
          <ListRow
            title={name}
            subtitle={[
              t(`muscleGroups.${exercise.primaryMuscleGroup}`),
              exercise.equipment ? t(`equipment.${exercise.equipment}`) : null,
              exercise.name.kind === 'custom' ? t('customExercise.ownTag') : null,
            ]
              .filter(Boolean)
              .join(' · ')}
            leading={<ExerciseThumbnail exerciseId={exercise.id} size={56} />}
            trailing={renderTrailing?.(exercise)}
            accessibilityLabel={getAccessibilityLabel?.(exercise, name)}
            onPress={onPressExercise ? () => onPressExercise(exercise) : undefined}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Small gap between search and chips; chips add their own space below, before the list.
  container: { flex: 1, gap: Spacing.two },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 48,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
  },
  searchInput: { flex: 1, fontSize: 16, minHeight: 48 },
  chipsScroll: { flexGrow: 0 },
  chips: { gap: Spacing.two, paddingBottom: Spacing.two },
  list: { gap: Spacing.two },
});
