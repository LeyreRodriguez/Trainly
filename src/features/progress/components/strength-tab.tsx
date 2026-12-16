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
import { type CompletedSession, exerciseProgress, trainedExercises } from '@/domain/progress';
import { formatVolume } from '@/lib/format/volume';
import { formatWeight } from '@/lib/format/weight';
import { formatExerciseLabel } from '@/lib/i18n/exercise-name';

import { formatShortDate } from '../format';
import { useWeightUnit } from '@/features/profile/profile-context';

type StrengthTabProps = {
  sessions: CompletedSession[];
};

export function StrengthTab({ sessions }: StrengthTabProps) {
  const { t, i18n } = useTranslation();
  const unit = useWeightUnit();
  const exercises = trainedExercises(sessions);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (exercises.length === 0) {
    return (
      <Card>
        <ThemedText type="small" themeColor="textSecondary">
          {t('progress.noTrainedExercises')}
        </ThemedText>
      </Card>
    );
  }

  // The most recently trained exercise until the user picks another one.
  const selected = exercises.find((exercise) => exercise.exerciseId === selectedId) ?? exercises[0];
  const name = formatExerciseLabel(selected.exerciseId, selected.exerciseName, t);
  const progress = exerciseProgress(sessions, selected.exerciseId);
  const weight = (value: number) => formatWeight(value, i18n.language, unit);
  const lastPoint = progress.points[progress.points.length - 1];

  return (
    <View style={styles.container}>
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
        <View>
          <ThemedText type="smallBold">{name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('progress.oneRepMaxHint')}
          </ThemedText>
        </View>
        <LineChart
          points={progress.points.map((point) => ({
            label: formatShortDate(new Date(point.date), i18n.language),
            value: point.estimatedOneRepMaxKg,
          }))}
          formatValue={weight}
          accessibilityLabel={t('progress.oneRepMaxChart', {
            name,
            count: progress.points.length,
            last: weight(lastPoint?.estimatedOneRepMaxKg ?? 0),
            best: weight(progress.bestEstimatedOneRepMaxKg),
          })}
        />
      </Card>

      <View style={styles.tiles}>
        <StatTile
          icon={Icons.trophy}
          value={weight(progress.bestWeightKg)}
          label={t('progress.bestWeight')}
        />
        <StatTile
          icon={Icons.flame}
          value={weight(progress.bestEstimatedOneRepMaxKg)}
          label={t('progress.bestOneRepMax')}
        />
        <StatTile
          icon={Icons.chart}
          value={formatVolume(progress.totalVolumeKg, i18n.language, unit)}
          label={t('progress.totalVolume')}
        />
      </View>

      <View style={styles.section}>
        <ThemedText type="smallBold" accessibilityRole="header">
          {t('progress.bestSets')}
        </ThemedText>
        <Card style={styles.bestSets}>
          {progress.bestSets.map((set) => (
            <View key={set.sessionId} style={styles.bestSet} accessible>
              <ThemedText type="smallBold" style={styles.bestSetMain}>
                {t('progress.setSummary', { weight: weight(set.weightKg), reps: set.reps })}
              </ThemedText>
              <ThemedText type="small" themeColor="accent">
                {t('progress.oneRepMaxValue', { value: weight(set.estimatedOneRepMaxKg) })}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formatShortDate(new Date(set.date), i18n.language)}
              </ThemedText>
            </View>
          ))}
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.three },
  chips: { gap: Spacing.two },
  chartCard: { gap: Spacing.two },
  tiles: { flexDirection: 'row', gap: Spacing.two },
  section: { gap: Spacing.two },
  bestSets: { gap: Spacing.two },
  bestSet: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 32 },
  bestSetMain: { flex: 1 },
});
