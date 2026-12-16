import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Icons } from '@/components/ui/icon';
import { LineChart } from '@/components/ui/line-chart';
import { StatTile } from '@/components/ui/stat-tile';
import { Spacing } from '@/constants/theme';
import {
  cardioProgress,
  type CompletedSession,
  trainedCardioExercises,
  weeklyCardioMinutes,
} from '@/domain/progress';
import { formatExerciseLabel } from '@/lib/i18n/exercise-name';

import { formatShortDate } from '../format';

type CardioTabProps = { sessions: CompletedSession[]; now: Date };

/** Cardio minutes per week, and per exercise: minutes in each workout and your longest one. */
export function CardioTab({ sessions, now }: CardioTabProps) {
  const { t, i18n } = useTranslation();
  const exercises = trainedCardioExercises(sessions);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (exercises.length === 0) {
    return (
      <Card>
        <ThemedText type="small" themeColor="textSecondary">
          {t('progress.noCardio')}
        </ThemedText>
      </Card>
    );
  }

  const weeks = weeklyCardioMinutes(sessions, now);
  const thisWeek = weeks[weeks.length - 1].minutes;
  const minutes = (value: number) => t('progress.minutesValue', { count: Math.round(value) });
  const selected = exercises.find((exercise) => exercise.exerciseId === selectedId) ?? exercises[0];
  const name = formatExerciseLabel(selected.exerciseId, selected.exerciseName, t);
  const progress = cardioProgress(sessions, selected.exerciseId);

  return (
    <View style={styles.container}>
      <Card style={styles.chartCard}>
        <View>
          <ThemedText type="smallBold">{t('progress.weeklyCardio')}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('progress.weeklyCardioHint')}
          </ThemedText>
        </View>
        <LineChart
          points={weeks.map((week) => ({
            label: formatShortDate(week.weekStart, i18n.language),
            value: week.minutes,
          }))}
          formatValue={minutes}
          accessibilityLabel={t('progress.weeklyCardioChart', {
            value: minutes(thisWeek),
            max: minutes(Math.max(...weeks.map((week) => week.minutes))),
          })}
        />
      </Card>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}>
        {exercises.map((exercise) => (
          <Chip
            key={exercise.exerciseId}
            label={formatExerciseLabel(exercise.exerciseId, exercise.exerciseName, t)}
            selected={exercise.exerciseId === selected.exerciseId}
            onPress={() => setSelectedId(exercise.exerciseId)}
          />
        ))}
      </ScrollView>

      <Card style={styles.chartCard}>
        <ThemedText type="smallBold">{name}</ThemedText>
        <LineChart
          points={progress.points.map((point) => ({
            label: formatShortDate(new Date(point.date), i18n.language),
            value: point.minutes,
          }))}
          formatValue={minutes}
          accessibilityLabel={t('progress.cardioExerciseChart', {
            name,
            count: progress.points.length,
            best: minutes(progress.longest?.minutes ?? 0),
          })}
        />
      </Card>

      <View style={styles.tiles}>
        <StatTile
          icon={Icons.trophy}
          value={minutes(progress.longest?.minutes ?? 0)}
          label={
            progress.longest
              ? t('progress.longestOn', {
                  date: formatShortDate(new Date(progress.longest.date), i18n.language),
                })
              : t('progress.longest')
          }
        />
        <StatTile
          icon={Icons.timer}
          value={minutes(progress.totalMinutes)}
          label={t('progress.totalCardio')}
        />
        <StatTile
          icon={Icons.sessions}
          value={String(progress.points.length)}
          label={t('progress.stats.sessions')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.three },
  chips: { gap: Spacing.two },
  chartCard: { gap: Spacing.two },
  tiles: { flexDirection: 'row', gap: Spacing.two },
});
