import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Icon, Icons } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Radius, Spacing } from '@/constants/theme';
import {
  archiveCustomExercise,
  type CustomExerciseError,
  createCustomExercise,
  maxCustomExerciseNameLength,
  updateCustomExercise,
} from '@/domain/custom-exercise';
import {
  type Exercise,
  type ExerciseTracking,
  type MuscleGroup,
  muscleGroups,
} from '@/domain/exercise';
import { createId, nowIso } from '@/domain/ids';
import { useTheme } from '@/hooks/use-theme';
import { saveExercise } from '@/lib/database/repositories/exercise-repository';
import { formatExerciseName } from '@/lib/i18n/exercise-name';

type ExerciseFormModalProps = {
  visible: boolean;
  /** The exercise to edit; missing to create a new one. */
  exercise?: Exercise | null;
  /** Active exercises, to keep names unique. */
  existing: readonly Exercise[];
  onClose: () => void;
  onSaved: (exercise: Exercise) => void;
  onArchived?: (exercise: Exercise) => void;
};

type FormError = CustomExerciseError | 'saveFailed';

/** Create or edit an exercise of your own: name, muscle group and, when new, how it's logged. */
export function ExerciseFormModal({
  visible,
  exercise,
  existing,
  onClose,
  onSaved,
  onArchived,
}: ExerciseFormModalProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const db = useSQLiteContext();
  const isEditing = exercise != null;

  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('chest');
  const [tracking, setTracking] = useState<ExerciseTracking>('weightReps');
  const [error, setError] = useState<FormError | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Start from the exercise being edited, or blank, every time the form opens.
  useEffect(() => {
    if (!visible) {
      return;
    }
    setName(exercise?.name.kind === 'custom' ? exercise.name.value : '');
    setMuscleGroup(exercise?.primaryMuscleGroup ?? 'chest');
    setTracking(exercise?.tracking ?? 'weightReps');
    setError(null);
  }, [visible, exercise]);

  const existingNames = existing.map((other) => ({
    id: other.id,
    name: formatExerciseName(other.name, t),
  }));

  async function persist(toSave: Exercise): Promise<boolean> {
    setIsSaving(true);
    try {
      await saveExercise(db, toSave);
      return true;
    } catch (saveError: unknown) {
      console.error('Failed to save exercise', saveError);
      setError('saveFailed');
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSave() {
    const result = exercise
      ? updateCustomExercise(exercise, { name, muscleGroup }, existingNames)
      : createCustomExercise({ name, muscleGroup, tracking }, existingNames, createId);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (await persist(result.exercise)) {
      onSaved(result.exercise);
    }
  }

  function confirmArchive() {
    if (!exercise) {
      return;
    }
    Alert.alert(t('customExercise.archiveTitle'), t('customExercise.archiveMessage'), [
      { text: t('planning.cancel'), style: 'cancel' },
      {
        text: t('customExercise.archive'),
        style: 'destructive',
        onPress: async () => {
          const archived = archiveCustomExercise(exercise, nowIso());
          if (await persist(archived)) {
            onArchived?.(archived);
          }
        },
      },
    ]);
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ScreenHeader
            title={isEditing ? t('customExercise.editTitle') : t('customExercise.createTitle')}
            onBack={onClose}
          />
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive">
            <View style={styles.section}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                {t('customExercise.name')}
              </ThemedText>
              <TextInput
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  setError(null);
                }}
                placeholder={t('customExercise.namePlaceholder')}
                placeholderTextColor={theme.textSecondary}
                accessibilityLabel={t('customExercise.name')}
                returnKeyType="done"
                maxLength={maxCustomExerciseNameLength}
                autoFocus={!isEditing}
                style={[
                  styles.input,
                  { color: theme.text, backgroundColor: theme.backgroundElement },
                ]}
              />
              {error && (
                <ThemedText type="small" themeColor="danger" accessibilityRole="alert">
                  {t(`customExercise.errors.${error}`)}
                </ThemedText>
              )}
            </View>

            <View style={styles.section}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                {t('customExercise.muscleGroup')}
              </ThemedText>
              <View style={styles.chips}>
                {muscleGroups.map((group) => (
                  <Chip
                    key={group}
                    label={t(`muscleGroups.${group}`)}
                    selected={muscleGroup === group}
                    onPress={() => {
                      setMuscleGroup(group);
                      // Cardio is almost always logged by time.
                      if (!isEditing && group === 'cardio') {
                        setTracking('duration');
                      }
                    }}
                  />
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                {t('customExercise.tracking')}
              </ThemedText>
              {isEditing ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {t(`customExercise.trackingOptions.${tracking}`)}
                  {' · '}
                  {t('customExercise.trackingLocked')}
                </ThemedText>
              ) : (
                <SegmentedControl
                  options={[
                    { value: 'weightReps', label: t('customExercise.trackingOptions.weightReps') },
                    { value: 'duration', label: t('customExercise.trackingOptions.duration') },
                  ]}
                  value={tracking}
                  onChange={setTracking}
                />
              )}
            </View>

            {isEditing && onArchived && (
              <Pressable
                accessibilityRole="button"
                onPress={confirmArchive}
                style={styles.archiveButton}>
                <Icon name={Icons.trash} size={18} color="danger" />
                <ThemedText type="smallBold" themeColor="danger">
                  {t('customExercise.archive')}
                </ThemedText>
              </Pressable>
            )}
          </ScrollView>
          <View style={styles.footer}>
            <Button
              fullWidth
              label={isEditing ? t('planning.save') : t('customExercise.create')}
              isLoading={isSaving}
              onPress={() => void handleSave()}
            />
          </View>
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  content: { gap: Spacing.four, paddingBottom: Spacing.four },
  section: { gap: Spacing.two },
  input: {
    minHeight: 48,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  archiveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    minHeight: 44,
  },
  footer: { paddingVertical: Spacing.three },
});
