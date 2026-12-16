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
import { type MoveDirection, moveItem } from '@/domain/reorder';
import { createId, nowIso } from '@/domain/ids';
import type { Routine } from '@/domain/routine';
import {
  createRoutine,
  newExerciseDraft,
  routineToDraft,
  updateRoutine,
  type RoutineExerciseDraft,
  type RoutineValidationError,
} from '@/domain/routine-rules';
import { ExerciseBrowser } from '@/features/exercises/components/exercise-browser';
import { ExerciseFormModal } from '@/features/exercises/components/exercise-form-modal';
import { ExerciseThumbnail } from '@/features/exercises/components/exercise-thumbnail';
import { useExerciseCatalog } from '@/features/exercises/hooks/use-exercise-catalog';
import { useTheme } from '@/hooks/use-theme';
import { archiveRoutine, saveRoutine } from '@/lib/database/repositories/routine-repository';
import { formatDuration } from '@/lib/format/duration';
import { formatExerciseName } from '@/lib/i18n/exercise-name';

import { KeyboardDoneBar } from '@/components/ui/keyboard-done-bar';
import {
  AddExerciseButton,
  addLabel,
  countByExercise,
} from '@/features/exercises/components/add-exercise-button';

import { RoutineExerciseEditor } from '../components/routine-exercise-editor';
import { useConfirmDeleteRoutine } from '../hooks/use-confirm-delete-routine';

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
  const confirmDeleteRoutine = useConfirmDeleteRoutine();

  const [name, setName] = useState(() => routine?.name ?? '');
  const [exercises, setExercises] = useState<RoutineExerciseDraft[]>(() =>
    routine ? routineToDraft(routine).exercises : [],
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [isCreatingExercise, setIsCreatingExercise] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const catalogExercises = catalog.status === 'success' ? catalog.exercises : [];
  const exercisesById: ReadonlyMap<string, Exercise> =
    catalog.status === 'success' ? catalog.byId : new Map();
  /** How many times each exercise is in the routine (the same one can be added again). */
  const addedCounts = countByExercise(exercises);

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

  /**
   * Adds the exercise, also when it's already in the routine (e.g. squats at the start and
   * at the end). New rows get a temporary id to tell them apart; saving gives them a real one.
   */
  function addExercise(exercise: Exercise) {
    const draft = { ...newExerciseDraft(exercise), id: createId() };
    setExercises((current) => [...current, draft]);
    setExpandedId(draft.id);
  }

  /** A new exercise of yours goes straight into the routine. */
  async function handleExerciseCreated(exercise: Exercise) {
    setIsCreatingExercise(false);
    await catalog.reload();
    addExercise(exercise);
  }

  /** Puts the edited copy of an exercise in place of the old one. */
  function replaceExercise(edited: RoutineExerciseDraft) {
    setExercises((current) =>
      current.map((exercise) => (exercise.id === edited.id ? edited : exercise)),
    );
  }

  function moveExercise(index: number, direction: MoveDirection) {
    setExercises((current) => moveItem(current, index, direction) ?? current);
  }

  function removeExercise(draftId: string | undefined) {
    setExercises((current) => current.filter((exercise) => exercise.id !== draftId));
    setExpandedId((current) => (current === draftId ? null : current));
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
              onCreateExercise={() => setIsCreatingExercise(true)}
              onPressExercise={addExercise}
              getAccessibilityLabel={(exercise, exerciseName) =>
                addLabel(exerciseName, addedCounts.get(exercise.id) ?? 0, t)
              }
              renderTrailing={(exercise) => (
                <AddExerciseButton count={addedCounts.get(exercise.id) ?? 0} />
              )}
            />
          )}
          <ExerciseFormModal
            visible={isCreatingExercise}
            existing={catalogExercises}
            onClose={() => setIsCreatingExercise(false)}
            onSaved={(exercise) => void handleExerciseCreated(exercise)}
          />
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

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets>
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
              returnKeyType="done"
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
              const isExpanded = expandedId === draft.id;
              return (
                <Card key={draft.id} style={styles.exerciseCard}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('planning.editExercise', { name: label })}
                    accessibilityState={{ expanded: isExpanded }}
                    onPress={() => setExpandedId(isExpanded ? null : (draft.id ?? null))}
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
                        {draft.targetDurationSeconds !== null
                          ? t('planning.cardioSummary', {
                              count: draft.workingSets,
                              minutes: Math.round(draft.targetDurationSeconds / 60),
                            })
                          : `${t('planning.exerciseSummary', {
                              sets: draft.workingSets,
                              min: draft.targetRepsMin,
                              max: draft.targetRepsMax,
                            })} · ${formatDuration(draft.targetRestSeconds)}`}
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
                      onRemove={() => removeExercise(draft.id)}
                      onMoveUp={index > 0 ? () => moveExercise(index, -1) : undefined}
                      onMoveDown={
                        index < exercises.length - 1 ? () => moveExercise(index, 1) : undefined
                      }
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
              onPress={() => confirmDeleteRoutine(routine, () => void handleDelete(routine))}
              style={styles.deleteButton}>
              <Icon name={Icons.trash} size={18} color="danger" />
              <ThemedText type="smallBold" themeColor="danger">
                {t('planning.deleteRoutine')}
              </ThemedText>
            </Pressable>
          )}
        </ScrollView>
        <KeyboardDoneBar />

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
  footer: { paddingVertical: Spacing.three },
});
