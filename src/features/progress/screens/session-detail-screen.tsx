import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icons } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Radius, Spacing } from '@/constants/theme';
import { type CompletedSession, summarizeSession } from '@/domain/progress';
import { isDurationSet, type SessionExercise, type WorkoutSet } from '@/domain/workout-session';
import { ExerciseNotes } from '@/features/training/components/exercise-notes';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';
import { formatVolume } from '@/lib/format/volume';
import { formatWeight } from '@/lib/format/weight';
import { formatExerciseEquipment, formatExerciseName } from '@/lib/i18n/exercise-name';

import { formatLongDate, formatTrainedTime } from '../format';
import { useSessionDetail } from '../hooks/use-session-detail';
import { useWeightUnit } from '@/features/profile/profile-context';

/** Read-only detail of a finished workout. */
export default function SessionDetailScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { state, reload } = useSessionDetail(sessionId);

  function renderContent() {
    switch (state.status) {
      case 'loading':
        return <ActivityIndicator color={theme.accent} style={styles.status} />;
      case 'notFound':
        return (
          <ThemedText themeColor="textSecondary" style={styles.status}>
            {t('progress.sessionNotFound')}
          </ThemedText>
        );
      case 'error':
        return (
          <View style={styles.status}>
            <ThemedText>{t('progress.loadError')}</ThemedText>
            <Button variant="ghost" label={t('train.retry')} onPress={() => void reload()} />
          </View>
        );
      case 'ready':
        return <SessionDetail session={state.session} />;
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScreenHeader title={t('progress.sessionDetail')} onBack={() => router.back()} />
        {renderContent()}
      </SafeAreaView>
    </ThemedView>
  );
}

function SessionDetail({ session }: { session: CompletedSession }) {
  const { t, i18n } = useTranslation();
  const tabBarInset = useTabBarInset();
  const unit = useWeightUnit();
  const summary = summarizeSession(session);

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: tabBarInset + Spacing.four }]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <IconBadge name={Icons.dumbbell} size={72} radius={Radius.large} />
        <ThemedText type="subtitle" style={styles.centered}>
          {session.routineName}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
          {formatLongDate(new Date(session.startedAt), i18n.language)}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
          {[
            formatTrainedTime(summary.durationSeconds, t),
            t('progress.exerciseCount', { count: summary.exercises }),
            formatVolume(summary.volumeKg, i18n.language, unit),
          ].join(' · ')}
        </ThemedText>
      </View>

      {session.exercises.map((exercise) => (
        <ExerciseCard key={exercise.id} exercise={exercise} />
      ))}
    </ScrollView>
  );
}

function ExerciseCard({ exercise }: { exercise: SessionExercise }) {
  const { t, i18n } = useTranslation();
  const unit = useWeightUnit();
  const theme = useTheme();
  const logged = exercise.sets.filter((set) => set.status === 'completed');

  function describe(set: WorkoutSet): string {
    if (isDurationSet(set)) {
      return t('set.durationValue', { minutes: Math.round(set.durationSeconds / 60) });
    }
    return set.status === 'completed'
      ? t('progress.setSummary', {
          weight: formatWeight(set.weightKg, i18n.language, unit),
          reps: set.reps,
        })
      : '';
  }

  const equipment = formatExerciseEquipment(exercise.exerciseId, t);

  return (
    <Card style={styles.card}>
      <View>
        <ThemedText type="smallBold">{formatExerciseName(exercise.exerciseName, t)}</ThemedText>
        {equipment && (
          <ThemedText type="small" themeColor="textSecondary">
            {equipment}
          </ThemedText>
        )}
      </View>
      {exercise.notes !== null && <ExerciseNotes notes={exercise.notes} isCollapsed={false} />}
      {logged.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {t('progress.noLoggedSets')}
        </ThemedText>
      ) : (
        logged.map((set, index) => {
          const isWarmup = set.kind === 'warmup';
          const workingNumber = logged
            .slice(0, index + 1)
            .filter((candidate) => candidate.kind === 'working').length;
          return (
            <View key={set.id} style={styles.setRow} accessible>
              <View
                style={[
                  styles.badge,
                  isWarmup
                    ? { borderColor: theme.textSecondary, borderWidth: 1 }
                    : { backgroundColor: theme.accent },
                ]}>
                <ThemedText
                  type="smallBold"
                  themeColor={isWarmup ? 'textSecondary' : 'textOnAccent'}>
                  {isWarmup ? t('set.warmupShort') : workingNumber}
                </ThemedText>
              </View>
              <ThemedText type="small" style={styles.setMain}>
                {describe(set)}
              </ThemedText>
              {'rpe' in set && set.rpe !== null && (
                <ThemedText type="small" themeColor="textSecondary">
                  {t('progress.rpe', { value: set.rpe })}
                </ThemedText>
              )}
            </View>
          );
        })
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  status: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.five },
  content: { gap: Spacing.three },
  hero: { alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.three },
  centered: { textAlign: 'center' },
  card: { gap: Spacing.two },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 36 },
  badge: {
    minWidth: 28,
    height: 28,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setMain: { flex: 1 },
});
