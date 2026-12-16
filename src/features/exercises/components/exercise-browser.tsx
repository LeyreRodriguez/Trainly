import type { ReactNode } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Icon, Icons } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Radius, Spacing } from '@/constants/theme';
import type { Exercise, MuscleGroup } from '@/domain/exercise';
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
  /** Shows a "Crear ejercicio" button above the list. */
  onCreateExercise?: () => void;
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
  onCreateExercise,
}: ExerciseBrowserProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [filter, setFilter] = useState<MuscleFilter>('all');
  const [query, setQuery] = useState('');

  const groups = [...new Set(exercises.map((exercise) => exercise.primaryMuscleGroup))];
  const filters: MuscleFilter[] = ['all', ...groups];
  const normalizedQuery = normalize(query.trim());
  const visible = exercises
    .map((exercise) => ({ exercise, name: formatExerciseName(exercise.name, t) }))
    .filter(
      ({ exercise, name }) =>
        (filter === 'all' || exercise.primaryMuscleGroup === filter) &&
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
      <FlatList
        data={visible}
        keyExtractor={({ exercise }) => exercise.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.list, { paddingBottom: contentPaddingBottom }]}
        ListHeaderComponent={
          onCreateExercise ? (
            <Button
              variant="outline"
              fullWidth
              label={t('customExercise.createTitle')}
              icon={<Icon name={Icons.plus} size={16} color="accent" />}
              onPress={onCreateExercise}
            />
          ) : undefined
        }
        ListEmptyComponent={
          <ThemedText type="small" themeColor="textSecondary">
            {normalizedQuery ? t('planning.noSearchResults') : t('train.noExercises')}
          </ThemedText>
        }
        renderItem={({ item: { exercise, name } }) => (
          <ListRow
            title={name}
            subtitle={
              exercise.name.kind === 'custom'
                ? `${t(`muscleGroups.${exercise.primaryMuscleGroup}`)} · ${t('customExercise.ownTag')}`
                : t(`muscleGroups.${exercise.primaryMuscleGroup}`)
            }
            leading={<ExerciseThumbnail size={56} />}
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
