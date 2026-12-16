import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icons } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { dayPeriod } from '@/domain/training-summary';

type GreetingCardProps = { now: Date; displayName: string | null };

export function GreetingCard({ now, displayName }: GreetingCardProps) {
  const { t, i18n } = useTranslation();
  const date = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now);

  return (
    <Card style={styles.card}>
      <IconBadge name={Icons.calendar} size={44} />
      <View style={styles.texts}>
        <ThemedText type="smallBold">
          {displayName
            ? t('home.greetingNamed', {
                greeting: t(`home.greeting.${dayPeriod(now)}`),
                name: displayName,
              })
            : t(`home.greeting.${dayPeriod(now)}`)}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('home.today', { date })}
        </ThemedText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  texts: { flex: 1, gap: 2 },
});
