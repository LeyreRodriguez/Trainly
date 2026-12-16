import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { WorkoutSession } from '@/domain/workout-session';
import { formatDuration } from '@/lib/format/duration';

type SessionHeaderProps = { session: WorkoutSession; onDiscard: () => void };

/**
 * Compact top bar: routine name and live elapsed time, with "Descartar" on the right.
 * Ticks on its own so the set list doesn't re-render.
 */
export function SessionHeader({ session, onDiscard }: SessionHeaderProps) {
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
      <View style={styles.texts}>
        <ThemedText
          type="smallBold"
          numberOfLines={1}
          style={styles.title}
          accessibilityRole="header">
          {session.routineName}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('train.sessionMeta', { elapsed, count: session.exercises.length })}
        </ThemedText>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('train.discardLabel')}
        onPress={onDiscard}
        hitSlop={8}
        style={styles.discard}>
        <ThemedText type="small" themeColor="danger">
          {t('train.discardShort')}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
  },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 18, lineHeight: 24 },
  discard: { minHeight: 44, justifyContent: 'center', paddingLeft: Spacing.two },
});
