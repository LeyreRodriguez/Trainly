import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card } from '@/components/ui/card';
import { Icon, Icons, type IconName } from '@/components/ui/icon';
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
};

/** An exercise from the library: technique video slot, what it works and your records. */
export function ExerciseDetailModal({ exercise, onClose }: ExerciseDetailModalProps) {
  const { t } = useTranslation();
  return (
    <Modal visible={exercise !== null} animationType="slide" onRequestClose={onClose}>
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ScreenHeader
            title={exercise ? formatExerciseName(exercise.name, t) : ''}
            onBack={onClose}
          />
          {exercise && <ExerciseDetail exercise={exercise} />}
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

function ExerciseDetail({ exercise }: { exercise: Exercise }) {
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
    const divider = (
      <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />
    );
    return (
      <Card style={styles.records}>
        {isCardio ? (
          record.longestMinutes && (
            <RecordStat
              label={t('exerciseDetail.longest')}
              value={t('progress.minutesValue', { count: record.longestMinutes.value })}
              date={date(record.longestMinutes.date)}
            />
          )
        ) : (
          <>
            {record.heaviest && (
              <RecordStat
                label={t('exerciseDetail.heaviest')}
                value={weight(record.heaviest.value)}
                detail={t('exerciseDetail.reps', { count: record.heaviest.reps })}
                date={date(record.heaviest.date)}
              />
            )}
            {record.heaviest && record.bestOneRepMax && divider}
            {record.bestOneRepMax && (
              <RecordStat
                label={t('exerciseDetail.bestOneRepMax')}
                value={weight(record.bestOneRepMax.value)}
                date={date(record.bestOneRepMax.date)}
              />
            )}
          </>
        )}
        {record.lastTrainedAt && (
          <>
            {divider}
            <View style={styles.footer}>
              <Icon name={Icons.calendar} size={14} color="textSecondary" />
              <ThemedText type="small" themeColor="textSecondary" style={styles.footerText}>
                {t('exerciseDetail.timesDone', { count: record.sessions })} ·{' '}
                {t('exerciseDetail.lastTimeOn', { date: date(record.lastTrainedAt) })}
              </ThemedText>
            </View>
          </>
        )}
      </Card>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ExerciseMedia exerciseId={exercise.id} exerciseName={name} />

      <View style={styles.facts}>
        <Fact icon={Icons.person} text={t(`muscleGroups.${exercise.primaryMuscleGroup}`)} />
        {exercise.equipment && (
          <Fact
            icon={Icons.dumbbell}
            text={t(`equipment.${exercise.equipment}`)}
            accessibilityLabel={t('exerciseDetail.equipmentLabel', {
              equipment: t(`equipment.${exercise.equipment}`),
            })}
          />
        )}
        <Fact
          icon={isCardio ? Icons.timer : Icons.chart}
          text={t(`customExercise.trackingOptions.${exercise.tracking}`)}
        />
        {isCustom && <Fact icon={Icons.pencil} text={t('customExercise.ownTag')} />}
      </View>

      <View style={styles.recordsHeader}>
        <Icon name={Icons.trophy} size={16} color="accent" />
        <ThemedText type="smallBold" accessibilityRole="header">
          {t('exerciseDetail.records')}
        </ThemedText>
      </View>
      {renderRecords()}
      {!isCardio && (
        <ThemedText type="small" themeColor="textSecondary">
          {t('exerciseDetail.recordsHint')}
        </ThemedText>
      )}
    </ScrollView>
  );
}

function Fact({
  icon,
  text,
  accessibilityLabel,
}: {
  icon: IconName;
  text: string;
  accessibilityLabel?: string;
}) {
  return (
    <View style={styles.fact} accessible accessibilityLabel={accessibilityLabel ?? text}>
      <Icon name={icon} size={16} color="accent" />
      <ThemedText type="small">{text}</ThemedText>
    </View>
  );
}

/** One record: the amount is the hero, with what it's about above and when below. */
function RecordStat({
  label,
  value,
  detail,
  date,
}: {
  label: string;
  value: string;
  /** Next to the value, e.g. "× 3 reps". */
  detail?: string;
  date: string;
}) {
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityLabel={[
        label,
        detail ? `${value} ${detail}` : value,
        t('exerciseDetail.onDate', { date }),
      ].join(', ')}
      style={styles.stat}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={styles.statValueRow}>
        <ThemedText style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </ThemedText>
        {detail && (
          <ThemedText type="smallBold" themeColor="textSecondary" numberOfLines={1}>
            {detail}
          </ThemedText>
        )}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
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
  recordsHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  records: { gap: Spacing.three },
  stat: { gap: 2 },
  statValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  statValue: { fontSize: 34, lineHeight: 40, fontWeight: '700', flexShrink: 1 },
  divider: { height: StyleSheet.hairlineWidth },
  footerText: { flexShrink: 1 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, flexWrap: 'wrap' },
});
