import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { Radius, Spacing } from '@/constants/theme';
import { type CompletedSession, summarizeSession } from '@/domain/progress';
import { useTheme } from '@/hooks/use-theme';
import { formatVolume } from '@/lib/format/volume';

import { formatShortDate, formatTrainedTime } from '../format';
import { useWeightUnit } from '@/features/profile/profile-context';

type SessionRowProps = {
  session: CompletedSession;
  onPress: () => void;
};

/** One finished workout in a list: date, routine, duration, volume and sets. */
export function SessionRow({ session, onPress }: SessionRowProps) {
  const { t, i18n } = useTranslation();
  const unit = useWeightUnit();
  const theme = useTheme();
  const summary = summarizeSession(session);
  const date = formatShortDate(new Date(session.startedAt), i18n.language);
  const meta = [
    formatTrainedTime(summary.durationSeconds, t),
    formatVolume(summary.volumeKg, i18n.language, unit),
    t('progress.setCount', { count: summary.completedSets }),
  ].join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${session.routineName}, ${date}. ${meta}`}
      accessibilityHint={t('progress.openSessionHint')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
      ]}>
      <IconBadge name={Icons.dumbbell} size={44} radius={Radius.medium} />
      <View style={styles.texts}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {session.routineName}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {date} · {meta}
        </ThemedText>
      </View>
      <Icon name={Icons.chevronRight} size={16} color="textSecondary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: Radius.large,
    minHeight: 64,
  },
  texts: { flex: 1, gap: 2 },
});
