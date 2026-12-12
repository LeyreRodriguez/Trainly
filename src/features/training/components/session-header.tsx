import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icons } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { Spacing } from '@/constants/theme';
import type { WorkoutSession } from '@/domain/workout-session';
import { formatDuration } from '@/lib/format/duration';

type SessionHeaderProps = { session: WorkoutSession };

/** Session title with a live elapsed time. Ticks on its own so the set list doesn't re-render. */
export function SessionHeader({ session }: SessionHeaderProps) {
  const { t } = useTranslation();
  const startedAtMs = Date.parse(session.startedAt);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const elapsed = formatDuration((now - startedAtMs) / 1000);

  return (
    <View style={styles.container}>
      <IconBadge name={Icons.dumbbell} size={80} />
      <ThemedText style={styles.title} accessibilityRole="header">
        {session.routineName}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {t('train.sessionMeta', { elapsed, count: session.exercises.length })}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.three },
  title: { fontSize: 26, lineHeight: 32, fontWeight: 700, textAlign: 'center' },
});
