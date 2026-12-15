import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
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
import { Radius, Spacing } from '@/constants/theme';
import type { Exercise } from '@/domain/exercise';
import { createId, nowIso } from '@/domain/ids';
import type { Routine } from '@/domain/routine';
import {
  createRoutine,
  defaultRoutineExercise,
  routineToDraft,
  updateRoutine,
  type RoutineExerciseDraft,
  type RoutineValidationError,
} from '@/domain/routine-rules';
import { ExerciseBrowser } from '@/features/exercises/components/exercise-browser';
import { ExerciseThumbnail } from '@/features/exercises/components/exercise-thumbnail';
import { useExerciseCatalog } from '@/features/exercises/hooks/use-exercise-catalog';
import { useTheme } from '@/hooks/use-theme';
import { archiveRoutine, saveRoutine } from '@/lib/database/repositories/routine-repository';
import { formatDuration } from '@/lib/format/duration';
import { formatExerciseName } from '@/lib/i18n/exercise-name';

import { RoutineExerciseEditor } from '../components/routine-exercise-editor';

type EditorError = RoutineValidationError | 'saveFailed';

type RoutineEditorProps = {
  /** The routine to edit, or null to create a new one. */
  routine: Routine | null;
};

/** Route /planning/new: the editor with an empty routine. */
export default function NewRoutineScreen() {
  return <RoutineEditor routine={null} />;
}

/** Creates a routine (routine = null) or edits an existing one. */
export function RoutineEditor({ routine }: RoutineEditorProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const db = useSQLiteContext();
  const catalog = useExerciseCatalog();

  const [name, setName] = useState(() => routine?.name ?? '');
  const [exercises, setExercises] = useState<RoutineExerciseDraft[]>(() =>
    routine ? routineToDraft(routine).exercises : [],
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);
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

  function showError(error: EditorError) {
    Alert.alert(t('planning.errorTitle'), t(`planning.errors.${error}`));
  }

  function toggleExercise(exercise: Exercise) {
    if (addedIds.has(exercise.id)) {
      removeExercise(exercise.id);
      return;
    }
    setExercises((current) => [...current, { exerciseId: exercise.id, ...defaultRoutineExercise }]);
    setExpandedId(exercise.id);
  }

  /** Puts the edited copy of an exercise in place of the old one. */
  function replaceExercise(edited: RoutineExerciseDraft) {
    setExercises((current) =>
      current.map((exercise) => (exercise.exerciseId === edited.exerciseId ? edited : exercise)),
    );
  }

  function removeExercise(exerciseId: string) {
    setExercises((current) => current.filter((exercise) => exercise.exerciseId !== exerciseId));
    setExpandedId((current) => (current === exerciseId ? null : current));
  }

  async function handleSave() {
    const draft = { name, exercises };
    const dependencies = { createId, now: nowIso };
    const result = routine
      ? updateRoutine(routine, draft, dependencies)
      : createRoutine(draft, dependencies);
    if (!result.ok) {
      showError(result.error);
      return;
    }
    setIsSaving(true);
    try {
      await saveRoutine(db, result.routine);
      router.back();
    } catch (saveError: unknown) {
      console.error('Failed to save routine', saveError);
      setIsSaving(false);
      showError('saveFailed');
    }
  }

  function confirmDelete(routineToDelete: Routine) {
    Alert.alert(
      t('planning.deleteConfirmTitle', { name: routineToDelete.name }),
      t('planning.deleteConfirmMessage'),
      [
        { text: t('planning.cancel'), style: 'cancel' },
        {
          text: t('planning.deleteRoutine'),
          style: 'destructive',
          onPress: () => void handleDelete(routineToDelete),
        },
      ],
    );
  }

  async function handleDelete(routineToDelete: Routine) {
    try {
      await archiveRoutine(db, routineToDelete.id, nowIso());
      router.back();
    } catch (deleteError: unknown) {
      console.error('Failed to delete routine', deleteError);
      Alert.alert(t('planning.deleteFailed'));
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
        <ScreenHeader
          title={routine ? t('planning.editRoutine') : t('planning.newRoutine')}
          onBack={() => router.back()}
        />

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
                    <RoutineExerciseEditor
                      draft={draft}
                      exerciseName={label}
                      onChange={replaceExercise}
                      onRemove={() => removeExercise(draft.exerciseId)}
                    />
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

          {routine && (
            <Pressable
              accessibilityRole="button"
              onPress={() => confirmDelete(routine)}
              style={styles.deleteButton}>
              <Icon name={Icons.trash} size={18} color="danger" />
              <ThemedText type="smallBold" themeColor="danger">
                {t('planning.deleteRoutine')}
              </ThemedText>
            </Pressable>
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
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    minHeight: 48,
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
