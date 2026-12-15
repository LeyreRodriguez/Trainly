import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  LayoutAnimation,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, Icons } from '@/components/ui/icon';
import { BottomTabInset, Spacing } from '@/constants/theme';
import type { CompletedWorkoutSet, WorkoutSession, WorkoutSet } from '@/domain/workout-session';
import type { SetInput } from '@/domain/workout-session-rules';
import { ExerciseThumbnail } from '@/features/exercises/components/exercise-thumbnail';
import { formatDuration } from '@/lib/format/duration';
import { formatExerciseName } from '@/lib/i18n/exercise-name';

import type { LogSetError } from '../hooks/use-workout-session';
import { ExerciseNotes } from './exercise-notes';
import { SessionHeader } from './session-header';
import { setColumns, SetRow } from './set-row';

type ActiveWorkoutProps = {
  session: WorkoutSession;
  /** Shown above the finish button while a rest is running. */
  restTimer: ReactNode;
  onLogSet: (
    sessionExerciseId: string,
    set: WorkoutSet,
    input: SetInput,
  ) => Promise<LogSetError | null>;
  onFinish: () => void;
};

/** Last completed set of the same kind before the given position, used to prefill values. */
function findPreviousCompletedSet(sets: WorkoutSet[], index: number): CompletedWorkoutSet | null {
  for (let previous = index - 1; previous >= 0; previous--) {
    const candidate = sets[previous];
    if (candidate.status === 'completed' && candidate.kind === sets[index].kind) {
      return candidate;
    }
  }
  return null;
}

export function ActiveWorkout({ session, restTimer, onLogSet, onFinish }: ActiveWorkoutProps) {
  const { t } = useTranslation();
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(new Set());

  function toggleCollapsed(sessionExerciseId: string) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (!next.delete(sessionExerciseId)) {
        next.add(sessionExerciseId);
      }
      return next;
    });
  }

  function confirmFinish() {
    const pendingSets = session.exercises
      .flatMap((exercise) => exercise.sets)
      .filter((set) => set.kind === 'working' && set.status === 'pending').length;
    Alert.alert(
      t('train.finishConfirmTitle'),
      pendingSets > 0
        ? t('train.finishConfirmPending', { count: pendingSets })
        : t('train.finishConfirmNone'),
      [
        { text: t('train.keepTraining'), style: 'cancel' },
        { text: t('train.confirmFinish'), style: 'destructive', onPress: onFinish },
      ],
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <SessionHeader session={session} />

        {session.exercises.map((exercise) => {
          const workingSets = exercise.sets.filter((set) => set.kind === 'working');
          const done = workingSets.filter((set) => set.status === 'completed').length;
          const exerciseName = formatExerciseName(exercise.exerciseName, t);
          const isCollapsed = collapsedIds.has(exercise.id);

          return (
            <Card key={exercise.id} style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={exerciseName}
                accessibilityHint={t(isCollapsed ? 'train.expandHint' : 'train.collapseHint')}
                accessibilityState={{ expanded: !isCollapsed }}
                onPress={() => toggleCollapsed(exercise.id)}
                style={styles.exerciseHeader}>
                <ExerciseThumbnail size={56} />
                <View style={styles.exerciseTexts}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {exerciseName}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t('train.target', {
                      min: exercise.targetRepsMin,
                      max: exercise.targetRepsMax,
                      rest: formatDuration(exercise.targetRestSeconds),
                    })}
                  </ThemedText>
                </View>
                <ThemedText
                  type="smallBold"
                  themeColor={done === workingSets.length ? 'accent' : 'textSecondary'}>
                  {t('train.setsDone', { done, total: workingSets.length })}
                </ThemedText>
                <Icon
                  name={isCollapsed ? Icons.chevronRight : Icons.chevronDown}
                  color="textSecondary"
                />
              </Pressable>
              {exercise.notes !== null && (
                <ExerciseNotes notes={exercise.notes} isCollapsed={isCollapsed} />
              )}
              {/* Hidden instead of unmounted, so values typed but not logged yet are kept. */}
              <View style={[styles.sets, isCollapsed && styles.hidden]}>
                <View style={styles.tableHeader} importantForAccessibility="no-hide-descendants">
                  <ColumnTitle style={setColumns.set}>{t('set.setColumn')}</ColumnTitle>
                  <ColumnTitle style={setColumns.value}>{t('set.weightUnit')}</ColumnTitle>
                  <ColumnTitle style={setColumns.value}>{t('set.reps')}</ColumnTitle>
                  <ColumnTitle style={setColumns.rpe}>RPE</ColumnTitle>
                  <View style={setColumns.check}>
                    <Icon name={Icons.check} size={14} color="textSecondary" />
                  </View>
                </View>

                {exercise.sets.map((set, index) => {
                  const workingNumber = exercise.sets
                    .slice(0, index + 1)
                    .filter((candidate) => candidate.kind === 'working').length;
                  return (
                    <SetRow
                      key={set.id}
                      set={set}
                      label={set.kind === 'warmup' ? t('set.warmupShort') : String(workingNumber)}
                      previousSet={findPreviousCompletedSet(exercise.sets, index)}
                      onLog={(input) => onLogSet(exercise.id, set, input)}
                    />
                  );
                })}
              </View>
            </Card>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        {restTimer}
        <Button
          fullWidth
          label={t('train.finish')}
          icon={<Icon name={Icons.checkCircle} size={18} color="textOnAccent" />}
          onPress={confirmFinish}
        />
      </View>
    </View>
  );
}

function ColumnTitle({ children, style }: { children: string; style: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.columnTitle}>
        {children}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { gap: Spacing.three, paddingBottom: Spacing.four },
  card: { padding: 12, gap: Spacing.two },
  exerciseHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sets: { gap: Spacing.two },
  hidden: { display: 'none' },
  exerciseTexts: { flex: 1, gap: 2 },
  tableHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  columnTitle: { textAlign: 'center', textTransform: 'uppercase', fontSize: 12 },
  footer: {
    gap: Spacing.one,
    paddingTop: Spacing.one,
    paddingBottom: BottomTabInset + Spacing.one,
  },
});
