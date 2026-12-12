import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type MotivationCardProps = { sessionsThisWeek: number };

export function MotivationCard({ sessionsThisWeek }: MotivationCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const hasTrained = sessionsThisWeek > 0;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: `${theme.accent}1A`, borderColor: `${theme.accent}40` },
      ]}>
      <Icon name={Icons.trophy} size={28} color="accent" />
      <View style={styles.texts}>
        <ThemedText type="smallBold">
          {hasTrained ? t('home.motivationTitle') : t('home.startWeekTitle')}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {hasTrained
            ? t('home.motivationText', { count: sessionsThisWeek })
            : t('home.startWeekHint')}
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
