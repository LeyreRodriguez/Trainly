import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Icons } from '@/components/ui/icon';
import { StatTile } from '@/components/ui/stat-tile';
import { Spacing } from '@/constants/theme';
import type { WeeklySummary } from '@/domain/training-summary';
import { formatVolume } from '@/lib/format/volume';
import { useWeightUnit } from '@/features/profile/profile-context';

type SummaryGridProps = {
  week: WeeklySummary;
  streakWeeks: number;
};

export function SummaryGrid({ week, streakWeeks }: SummaryGridProps) {
  const { t, i18n } = useTranslation();
  const unit = useWeightUnit();
  const totalMinutes = Math.round(week.trainedSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const time =
    hours > 0 ? t('home.hoursMinutes', { hours, minutes }) : t('home.minutes', { minutes });

  return (
    <View style={styles.grid}>
      <View style={styles.row}>
        <StatTile
          icon={Icons.sessions}
          value={String(week.sessions)}
          label={t('home.stats.sessions')}
        />
        <StatTile
          icon={Icons.chart}
          value={formatVolume(week.volumeKg, i18n.language, unit)}
          label={t('home.stats.volume')}
        />
      </View>
      <View style={styles.row}>
        <StatTile icon={Icons.timer} value={time} label={t('home.stats.time')} />
        <StatTile
          icon={Icons.flame}
          value={t('home.streakWeeks', { count: streakWeeks })}
          label={t('home.stats.streak')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: Spacing.two },
  row: { flexDirection: 'row', gap: Spacing.two },
});
