import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { Radius } from '@/constants/theme';
import type { DayEvent } from '@/domain/calendar';
import type { Routine } from '@/domain/routine';
import { estimateRoutineMinutes } from '@/domain/training-summary';
import { useTheme } from '@/hooks/use-theme';

type DayEventRowProps = {
  event: DayEvent;
  /** Null when the routine was archived. */
  routine: Routine | null;
  onPress?: () => void;
  onLongPress?: () => void;
};

export function DayEventRow({ event, routine, onPress, onLongPress }: DayEventRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const session = event.session;
  const isDone = session !== null;
  const name = routine?.name ?? session?.routineName ?? '';

  const minutes = session
    ? Math.round((Date.parse(session.finishedAt) - Date.parse(session.startedAt)) / 60_000)
    : routine
      ? estimateRoutineMinutes(routine)
      : null;
  const exerciseCount = session?.exerciseCount ?? routine?.exercises.length ?? 0;
  const isWeekly =
    event.kind === 'planned' && event.plannedWorkout.recurringWorkoutId !== undefined;
  const details = [
    minutes === null
      ? null
      : session
        ? t('calendar.durationMinutes', { minutes })
        : t('home.estimatedMinutes', { minutes }),
    t('planning.exerciseCount', { count: exerciseCount }),
    isWeekly ? t('calendar.weekly') : null,
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${name}, ${details}, ${isDone ? t('calendar.done') : t('calendar.pending')}`}
      accessibilityHint={
        onPress ? t('calendar.startHint') : onLongPress ? t('calendar.removeHint') : undefined
      }
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
      ]}>
      <IconBadge name={Icons.dumbbell} size={44} />
      <View style={styles.texts}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {name}
        </ThemedText>
        <View style={styles.detailsRow}>
          {isWeekly && <Icon name={Icons.repeat} size={14} color="textSecondary" />}
          <ThemedText type="small" themeColor="textSecondary" style={styles.details}>
            {details}
          </ThemedText>
        </View>
      </View>
      <Icon
        name={isDone ? Icons.checkCircle : Icons.circle}
        size={26}
        color={isDone ? 'accent' : 'textSecondary'}
      />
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
  },
  texts: { flex: 1, gap: 2 },
  detailsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  details: { flexShrink: 1 },
});
