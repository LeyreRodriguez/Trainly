import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, Icons } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Stepper } from '@/components/ui/stepper';
import { Radius, Spacing } from '@/constants/theme';
import type { Exercise } from '@/domain/exercise';
import { createId, nowIso } from '@/domain/ids';
import {
  createRoutine,
  defaultRoutineExercise,
  type RoutineExerciseDraft,
  type RoutineValidationError,
} from '@/domain/routine-rules';
import { ExerciseBrowser } from '@/features/exercises/components/exercise-browser';
import { ExerciseThumbnail } from '@/features/exercises/components/exercise-thumbnail';
import { useExerciseCatalog } from '@/features/exercises/hooks/use-exercise-catalog';
import { useTheme } from '@/hooks/use-theme';
import { saveRoutine } from '@/lib/database/repositories/routine-repository';
import { formatDuration } from '@/lib/format/duration';
import { formatExerciseName } from '@/lib/i18n/exercise-name';

type EditorError = RoutineValidationError | 'saveFailed';

export default function NewRoutineScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const db = useSQLiteContext();
  const catalog = useExerciseCatalog();

  const [name, setName] = useState('');
  const [exercises, setExercises] = useState<RoutineExerciseDraft[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [error, setError] = useState<EditorError | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const catalogExercises = catalog.status === 'success' ? catalog.exercises : [];
  const exercisesById = new Map(catalogExercises.map((exercise) => [exercise.id, exercise]));
  const addedIds = new Set(exercises.map((exercise) => exercise.exerciseId));

  // Android back button closes the picker instead of leaving the editor.
  useEffect(() => {
    if (!isPicking) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setIsPicking(false);
      return true;
    });
    return () => subscription.remove();
  }, [isPicking]);

  function exerciseLabel(exerciseId: string): string {
    const exercise = exercisesById.get(exerciseId);
    return exercise ? formatExerciseName(exercise.name, t) : exerciseId;
  }

  function toggleExercise(exercise: Exercise) {
    if (addedIds.has(exercise.id)) {
      removeExercise(exercise.id);
      return;
    }
    setExercises((current) => [...current, { exerciseId: exercise.id, ...defaultRoutineExercise }]);
    setExpandedId(exercise.id);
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
    setExpandedId((current) => (current === exerciseId ? null : current));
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

  if (isPicking) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ScreenHeader title={t('planning.addExercise')} onBack={() => setIsPicking(false)} />
          {catalog.status === 'loading' ? (
            <ActivityIndicator color={theme.accent} style={styles.centered} />
          ) : (
            <ExerciseBrowser
              exercises={catalogExercises}
              showSearch
              onPressExercise={toggleExercise}
              getAccessibilityLabel={(exercise, exerciseName) =>
                addedIds.has(exercise.id)
                  ? t('planning.alreadyAdded', { name: exerciseName })
                  : t('planning.addExerciseNamed', { name: exerciseName })
              }
              renderTrailing={(exercise) => (
                <View style={[styles.addCircle, { backgroundColor: theme.accent }]}>
                  <Icon
                    name={addedIds.has(exercise.id) ? Icons.check : Icons.plus}
                    size={18}
                    color="textOnAccent"
                  />
                </View>
              )}
            />
          )}
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader title={t('planning.newRoutine')} onBack={() => router.back()} />

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.section}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {t('planning.routineName')}
            </ThemedText>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('planning.routineNamePlaceholder')}
              placeholderTextColor={theme.textSecondary}
              accessibilityLabel={t('planning.routineName')}
              style={[
                styles.nameInput,
                { color: theme.text, backgroundColor: theme.backgroundElement },
              ]}
            />
          </View>

          <View style={styles.section}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {t('planning.exercisesSection')}
            </ThemedText>

            {exercises.length === 0 && (
              <Card>
                <ThemedText type="small" themeColor="textSecondary">
                  {t('planning.noExercisesYet')}
                </ThemedText>
              </Card>
            )}

            {exercises.map((draft, index) => {
              const label = exerciseLabel(draft.exerciseId);
              const isExpanded = expandedId === draft.exerciseId;
              return (
                <Card key={draft.exerciseId} style={styles.exerciseCard}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('planning.editExercise', { name: label })}
                    accessibilityState={{ expanded: isExpanded }}
                    onPress={() => setExpandedId(isExpanded ? null : draft.exerciseId)}
                    style={styles.exerciseHeader}>
                    <ThemedText type="smallBold" themeColor="textSecondary" style={styles.index}>
                      {index + 1}
                    </ThemedText>
                    <ExerciseThumbnail />
                    <View style={styles.exerciseTexts}>
                      <ThemedText type="smallBold" numberOfLines={1}>
                        {label}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {t('planning.exerciseSummary', {
                          sets: draft.workingSets,
                          min: draft.targetRepsMin,
                          max: draft.targetRepsMax,
                        })}
                        {' · '}
                        {formatDuration(draft.targetRestSeconds)}
                      </ThemedText>
                    </View>
                    <Icon
                      name={isExpanded ? Icons.chevronDown : Icons.chevronRight}
                      color="textSecondary"
                    />
                  </Pressable>

                  {isExpanded && (
                    <View style={styles.details}>
                      <Stepper
                        label={t('planning.workingSets')}
                        value={draft.workingSets}
                        min={1}
                        max={10}
                        onChange={(workingSets) =>
                          updateExercise(draft.exerciseId, { workingSets })
                        }
                      />
                      <Stepper
                        label={t('planning.warmupSets')}
                        value={draft.warmupSets}
                        min={0}
                        max={5}
                        onChange={(warmupSets) => updateExercise(draft.exerciseId, { warmupSets })}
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
                        formatValue={formatDuration}
                        onChange={(targetRestSeconds) =>
                          updateExercise(draft.exerciseId, { targetRestSeconds })
                        }
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('planning.removeExercise', { name: label })}
                        onPress={() => removeExercise(draft.exerciseId)}
                        style={styles.removeButton}>
                        <Icon name={Icons.trash} size={18} color="danger" />
                        <ThemedText type="smallBold" themeColor="danger">
                          {t('planning.remove')}
                        </ThemedText>
                      </Pressable>
                    </View>
                  )}
                </Card>
              );
            })}

            <Button
              variant="outline"
              fullWidth
              label={t('planning.addExercise')}
              icon={<Icon name={Icons.plus} size={16} color="accent" />}
              onPress={() => setIsPicking(true)}
            />
          </View>

          {error && (
            <ThemedText type="small" themeColor="danger" accessibilityRole="alert">
              {t(`planning.errors.${error}`)}
            </ThemedText>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <Button
            fullWidth
            label={t('planning.save')}
            isLoading={isSaving}
            onPress={() => void handleSave()}
          />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  centered: { flex: 1 },
  content: { gap: Spacing.four, paddingVertical: Spacing.two },
  section: { gap: Spacing.two },
  nameInput: {
    minHeight: 56,
    borderRadius: Radius.large,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  exerciseCard: { padding: 12, gap: Spacing.three },
  exerciseHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  index: { width: 16, textAlign: 'center' },
  exerciseTexts: { flex: 1, gap: 2 },
  details: { gap: Spacing.two },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    minHeight: 44,
  },
  addCircle: {
    width: 32,
    height: 32,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { paddingVertical: Spacing.three },
});
