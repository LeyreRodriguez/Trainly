import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, Icons } from '@/components/ui/icon';
import { LineChart } from '@/components/ui/line-chart';
import { StatTile } from '@/components/ui/stat-tile';
import { Spacing } from '@/constants/theme';
import { type CompletedSession, overallStats, weeklyVolume } from '@/domain/progress';
import { formatVolume } from '@/lib/format/volume';

import { formatShortDate, formatTrainedTime } from '../format';
import { SessionRow } from './session-row';
import { useWeightUnit } from '@/features/profile/profile-context';

const recentSessionsShown = 5;

type GeneralTabProps = {
  sessions: CompletedSession[];
  now: Date;
};

export function GeneralTab({ sessions, now }: GeneralTabProps) {
  const { t, i18n } = useTranslation();
  const unit = useWeightUnit();
  const router = useRouter();
  const weeks = weeklyVolume(sessions, now);
  const stats = overallStats(sessions, now);
  const thisWeek = weeks[weeks.length - 1].volumeKg;
  const bestWeek = Math.max(...weeks.map((week) => week.volumeKg));
  const format = (volumeKg: number) => formatVolume(volumeKg, i18n.language, unit);

  return (
    <View style={styles.container}>
      <Card style={styles.chartCard}>
        <View>
          <ThemedText type="smallBold">{t('progress.weeklyVolume')}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('progress.weeklyVolumeHint')}
          </ThemedText>
        </View>
        <LineChart
          points={weeks.map((week) => ({
            label: formatShortDate(week.weekStart, i18n.language),
            value: week.volumeKg,
          }))}
          formatValue={format}
          accessibilityLabel={t('progress.weeklyVolumeChart', {
            value: format(thisWeek),
            max: format(bestWeek),
          })}
        />
      </Card>

      <View style={styles.tiles}>
        <StatTile
          icon={Icons.sessions}
          value={String(stats.sessions)}
          label={t('progress.stats.sessions')}
        />
        <StatTile
          icon={Icons.timer}
          value={formatTrainedTime(stats.trainedSeconds, t)}
          label={t('progress.stats.time')}
        />
        <StatTile
          icon={Icons.calendar}
          value={String(stats.sessionsThisMonth)}
          label={t('progress.stats.thisMonth')}
        />
      </View>

      <View style={styles.section}>
        <ThemedText type="smallBold" accessibilityRole="header">
          {t('progress.history')}
        </ThemedText>
        {sessions.slice(0, recentSessionsShown).map((session) => (
          <SessionRow
            key={session.id}
            session={session}
            onPress={() =>
              router.push({
                pathname: '/progress/session/[sessionId]',
                params: { sessionId: session.id },
              })
            }
          />
        ))}
        <Button
          variant="outline"
          fullWidth
          label={t('progress.seeHistory')}
          icon={<Icon name={Icons.arrowRight} size={16} color="accent" />}
          onPress={() => router.push('/progress/history')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.three },
  chartCard: { gap: Spacing.two },
  tiles: { flexDirection: 'row', gap: Spacing.two },
  section: { gap: Spacing.two },
});
