import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Stepper } from '@/components/stepper';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { createId, nowIso } from '@/domain/ids';
import {
  createRoutine,
  defaultRoutineExercise,
  type RoutineExerciseDraft,
  type RoutineValidationError,
} from '@/domain/routine-rules';
import { useTheme } from '@/hooks/use-theme';
import { saveRoutine } from '@/lib/database/repositories/routine-repository';
import { formatExerciseName } from '@/lib/i18n/exercise-name';

import { useExerciseCatalog } from '../hooks/use-exercise-catalog';

type EditorError = RoutineValidationError | 'saveFailed';

function formatRest(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

export default function NewRoutineScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const db = useSQLiteContext();
  const catalog = useExerciseCatalog();

  const [name, setName] = useState('');
  const [exercises, setExercises] = useState<RoutineExerciseDraft[]>([]);
  const [error, setError] = useState<EditorError | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const catalogExercises = catalog.status === 'success' ? catalog.exercises : [];
  const exercisesById = new Map(catalogExercises.map((exercise) => [exercise.id, exercise]));
  const addedIds = new Set(exercises.map((exercise) => exercise.exerciseId));
  const availableExercises = catalogExercises.filter((exercise) => !addedIds.has(exercise.id));

  function addExercise(exerciseId: string) {
    setExercises((current) => [...current, { exerciseId, ...defaultRoutineExercise }]);
    setError(null);
  }

  function updateExercise(exerciseId: string, changes: Partial<RoutineExerciseDraft>) {
    setExercises((current) =>
      current.map((exercise) =>
        exercise.exerciseId === exerciseId ? { ...exercise, ...changes } : exercise,
      ),
    );
  }

  function removeExercise(exerciseId: string) {
    setExercises((current) => current.filter((exercise) => exercise.exerciseId !== exerciseId));
  }

  async function handleSave() {
    const result = createRoutine({ name, exercises }, { createId, now: nowIso });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setIsSaving(true);
    try {
      await saveRoutine(db, result.routine);
      router.back();
    } catch (saveError: unknown) {
      console.error('Failed to save routine', saveError);
      setError('saveFailed');
      setIsSaving(false);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            style={styles.headerButton}>
            <ThemedText type="small" themeColor="textSecondary">
              {t('planning.cancel')}
            </ThemedText>
          </Pressable>
          <ThemedText type="smallBold">{t('planning.newRoutine')}</ThemedText>
          <Pressable
            accessibilityRole="button"
            disabled={isSaving}
            onPress={handleSave}
            style={[styles.headerButton, styles.saveButton, { backgroundColor: theme.accent }]}>
            {isSaving ? (
              <ActivityIndicator color={theme.textOnAccent} />
            ) : (
              <ThemedText type="smallBold" themeColor="textOnAccent">
                {t('planning.save')}
              </ThemedText>
            )}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ThemedText type="small" themeColor="textSecondary">
            {t('planning.routineName')}
          </ThemedText>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('planning.routineNamePlaceholder')}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={t('planning.routineName')}
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          />

          {error && (
            <ThemedText accessibilityRole="alert" style={{ color: theme.accent }}>
              {t(`planning.errors.${error}`)}
            </ThemedText>
          )}

          {exercises.map((draft) => {
            const exercise = exercisesById.get(draft.exerciseId);
            return (
              <ThemedView key={draft.exerciseId} type="backgroundElement" style={styles.card}>
                <View style={styles.cardHeader}>
                  <ThemedText type="smallBold">
                    {exercise ? formatExerciseName(exercise.name, t) : draft.exerciseId}
                  </ThemedText>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => removeExercise(draft.exerciseId)}
                    style={styles.headerButton}>
                    <ThemedText type="small" themeColor="textSecondary">
                      {t('planning.remove')}
                    </ThemedText>
                  </Pressable>
                </View>
                <View style={styles.steppers}>
                  <Stepper
                    label={t('planning.warmupSets')}
                    value={draft.warmupSets}
                    min={0}
                    max={5}
                    onChange={(warmupSets) => updateExercise(draft.exerciseId, { warmupSets })}
                  />
                  <Stepper
                    label={t('planning.workingSets')}
                    value={draft.workingSets}
                    min={1}
                    max={10}
                    onChange={(workingSets) => updateExercise(draft.exerciseId, { workingSets })}
                  />
                  <Stepper
                    label={t('planning.repsMin')}
                    value={draft.targetRepsMin}
                    min={1}
                    max={50}
                    onChange={(targetRepsMin) =>
                      updateExercise(draft.exerciseId, { targetRepsMin })
                    }
                  />
                  <Stepper
                    label={t('planning.repsMax')}
                    value={draft.targetRepsMax}
                    min={1}
                    max={50}
                    onChange={(targetRepsMax) =>
                      updateExercise(draft.exerciseId, { targetRepsMax })
                    }
                  />
                  <Stepper
                    label={t('planning.rest')}
                    value={draft.targetRestSeconds}
                    min={0}
                    max={600}
                    step={15}
                    formatValue={formatRest}
                    onChange={(targetRestSeconds) =>
                      updateExercise(draft.exerciseId, { targetRestSeconds })
                    }
                  />
                </View>
              </ThemedView>
            );
          })}

          <ThemedText type="smallBold" style={styles.sectionTitle}>
            {t('planning.addExercise')}
          </ThemedText>
          {catalog.status === 'loading' && <ActivityIndicator color={theme.accent} />}
          <View style={styles.chips}>
            {availableExercises.map((exercise) => (
              <Pressable
                key={exercise.id}
                accessibilityRole="button"
                onPress={() => addExercise(exercise.id)}
                style={[styles.chip, { backgroundColor: theme.backgroundSelected }]}>
                <ThemedText type="small">+ {formatExerciseName(exercise.name, t)}</ThemedText>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  headerButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.two },
  saveButton: { borderRadius: Spacing.three, paddingHorizontal: Spacing.three },
  content: { padding: Spacing.four, gap: Spacing.three, paddingBottom: Spacing.six },
  input: {
    minHeight: 48,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  card: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.three },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  steppers: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  sectionTitle: { marginTop: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.five,
  },
});
