import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { weeklyGoalProgress } from '@/domain/profile';
import { useTheme } from '@/hooks/use-theme';

type MotivationCardProps = { sessionsThisWeek: number; weeklyGoal: number };

/** This week against your weekly goal (set in Perfil › Mis objetivos). */
export function MotivationCard({ sessionsThisWeek, weeklyGoal }: MotivationCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const progress = weeklyGoalProgress(sessionsThisWeek, weeklyGoal);

  const title = progress.reached
    ? t('home.goalReachedTitle')
    : progress.done > 0
      ? t('home.motivationTitle')
      : t('home.startWeekTitle');
  const text = progress.reached
    ? t('home.goalReachedText', { count: progress.done })
    : t('home.goalRemaining', {
        count: progress.remaining,
        done: progress.done,
        goal: progress.goal,
      });

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: `${theme.accent}1A`, borderColor: `${theme.accent}40` },
      ]}>
      <Icon name={Icons.trophy} size={28} color="accent" />
      <View style={styles.texts}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {text}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.large,
    borderWidth: 1,
  },
  texts: { flex: 1, gap: 2 },
});
