import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, Icons, type IconName } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import type { Exercise } from '@/domain/exercise';
import { exerciseRecord } from '@/domain/exercise-record';
import { useWeightUnit } from '@/features/profile/profile-context';
import { useCompletedSessions } from '@/features/progress/hooks/use-completed-sessions';
import { useTheme } from '@/hooks/use-theme';
import { formatWeight } from '@/lib/format/weight';
import { formatExerciseName } from '@/lib/i18n/exercise-name';

import { formatLongDate } from '@/features/progress/format';
import { ExerciseMedia } from './exercise-media';

type ExerciseDetailModalProps = {
  /** The exercise shown; null when closed. */
  exercise: Exercise | null;
  onClose: () => void;
  /** Only for your own exercises. */
  onEdit: (exercise: Exercise) => void;
};

/** An exercise from the library: technique video slot, what it works and your records. */
export function ExerciseDetailModal({ exercise, onClose, onEdit }: ExerciseDetailModalProps) {
  const { t } = useTranslation();
  return (
    <Modal visible={exercise !== null} animationType="slide" onRequestClose={onClose}>
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ScreenHeader
            title={exercise ? formatExerciseName(exercise.name, t) : ''}
            onBack={onClose}
          />
          {exercise && <ExerciseDetail exercise={exercise} onEdit={() => onEdit(exercise)} />}
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

function ExerciseDetail({ exercise, onEdit }: { exercise: Exercise; onEdit: () => void }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const unit = useWeightUnit();
  const { state } = useCompletedSessions();
  const name = formatExerciseName(exercise.name, t);
  const isCustom = exercise.name.kind === 'custom';
  const isCardio = exercise.tracking === 'duration';
  const date = (iso: string) => formatLongDate(new Date(iso), i18n.language);
  const weight = (kg: number) => formatWeight(kg, i18n.language, unit);

  function renderRecords() {
    if (state.status === 'loading') {
      return <ActivityIndicator color={theme.accent} />;
    }
    if (state.status === 'error') {
      return (
        <ThemedText type="small" themeColor="textSecondary">
          {t('exerciseDetail.loadError')}
        </ThemedText>
      );
    }
    const record = exerciseRecord(state.sessions, exercise.id);
    if (record.sessions === 0) {
      return (
        <Card>
          <ThemedText type="smallBold">{t('exerciseDetail.noRecordsTitle')}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('exerciseDetail.noRecordsText')}
          </ThemedText>
        </Card>
      );
    }
    return (
      <Card style={styles.records}>
        {isCardio ? (
          record.longestMinutes && (
            <RecordRow
              icon={Icons.trophy}
              label={t('exerciseDetail.longest')}
              value={t('progress.minutesValue', { count: record.longestMinutes.value })}
              date={date(record.longestMinutes.date)}
            />
          )
        ) : (
          <>
            {record.heaviest && (
              <RecordRow
                icon={Icons.trophy}
                label={t('exerciseDetail.heaviest')}
                value={t('progress.setSummary', {
                  weight: weight(record.heaviest.value),
                  reps: record.heaviest.reps,
                })}
                date={date(record.heaviest.date)}
              />
            )}
            {record.bestOneRepMax && (
              <RecordRow
                icon={Icons.flame}
                label={t('exerciseDetail.bestOneRepMax')}
                value={weight(record.bestOneRepMax.value)}
                date={date(record.bestOneRepMax.date)}
              />
            )}
          </>
        )}
        {record.lastTrainedAt && (
          <RecordRow
            icon={Icons.calendar}
            label={t('exerciseDetail.timesDone', { count: record.sessions })}
            value={t('exerciseDetail.lastTime')}
            date={date(record.lastTrainedAt)}
          />
        )}
      </Card>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ExerciseMedia exerciseName={name} />

      <View style={styles.facts}>
        <Fact icon={Icons.dumbbell} text={t(`muscleGroups.${exercise.primaryMuscleGroup}`)} />
        <Fact
          icon={isCardio ? Icons.timer : Icons.chart}
          text={t(`customExercise.trackingOptions.${exercise.tracking}`)}
        />
        {isCustom && <Fact icon={Icons.pencil} text={t('customExercise.ownTag')} />}
      </View>

      <ThemedText type="smallBold" accessibilityRole="header">
        {t('exerciseDetail.records')}
      </ThemedText>
      {renderRecords()}
      {!isCardio && (
        <ThemedText type="small" themeColor="textSecondary">
          {t('exerciseDetail.recordsHint')}
        </ThemedText>
      )}

      {isCustom && (
        <Button
          variant="outline"
          label={t('customExercise.editNamed', { name })}
          icon={<Icon name={Icons.pencil} size={16} color="accent" />}
          onPress={onEdit}
        />
      )}
    </ScrollView>
  );
}

function Fact({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={16} color="accent" />
      <ThemedText type="small">{text}</ThemedText>
    </View>
  );
}

function RecordRow({
  icon,
  label,
  value,
  date,
}: {
  icon: IconName;
  label: string;
  value: string;
  date: string;
}) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}, ${date}`} style={styles.recordRow}>
      <IconBadge name={icon} size={40} />
      <View style={styles.recordTexts}>
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
        <ThemedText type="smallBold">{value}</ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={styles.recordDate}>
        {date}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  content: { gap: Spacing.three, paddingBottom: Spacing.five },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  fact: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  records: { gap: Spacing.three },
  recordRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  recordTexts: { flex: 1, gap: 2 },
  recordDate: { textAlign: 'right', flexShrink: 1 },
});
