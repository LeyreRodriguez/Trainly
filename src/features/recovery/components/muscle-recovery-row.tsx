import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import type { MuscleRecovery } from '@/domain/recovery';
import { useTheme } from '@/hooks/use-theme';

import { formatTrainedAgo, levelColor } from '../format';

type MuscleRecoveryRowProps = { muscle: MuscleRecovery; now: Date };

/** Muscle group name, % bar and how long ago it was trained. */
export function MuscleRecoveryRow({ muscle, now }: MuscleRecoveryRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const name = t(`muscleGroups.${muscle.muscleGroup}`);
  const ago = formatTrainedAgo(muscle.lastTrainedAt, now, t);
  const color = theme[levelColor[muscle.level]];

  return (
    <View
      accessible
      accessibilityLabel={t('recovery.muscleLabel', {
        name,
        percent: muscle.recoveryPercent,
        level: t(`recovery.levels.${muscle.level}`),
        ago,
      })}
      style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="smallBold">{name}</ThemedText>
        <ThemedText type="smallBold" style={{ color }}>
          {`${muscle.recoveryPercent}%`}
        </ThemedText>
      </View>
      <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
        <View
          style={[styles.fill, { width: `${muscle.recoveryPercent}%`, backgroundColor: color }]}
        />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {t('recovery.trainedAgo', { ago })}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.one },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  track: { height: 8, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
});
