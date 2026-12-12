import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDuration } from '@/lib/format/duration';

import type { RestTimerState } from '../hooks/use-workout-session';

type RestTimerProps = {
  rest: RestTimerState;
  onAdjust: (deltaSeconds: number) => void;
  onSkip: () => void;
};

export function RestTimer({ rest, onAdjust, onSkip }: RestTimerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [now, setNow] = useState(() => Date.now());
  const hasVibratedRef = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const remainingSeconds = Math.ceil(rest.targetSeconds - (now - rest.startedAt) / 1000);
  const isOver = remainingSeconds <= 0;

  useEffect(() => {
    if (isOver && !hasVibratedRef.current) {
      hasVibratedRef.current = true;
      Vibration.vibrate();
    }
    if (!isOver) {
      hasVibratedRef.current = false;
    }
  }, [isOver]);

  return (
    <ThemedView type="backgroundElement" style={styles.container}>
      <View style={styles.texts}>
        <ThemedText type="small" themeColor="textSecondary">
          {isOver ? t('rest.ready') : t('rest.title')}
        </ThemedText>
        <ThemedText type="subtitle" themeColor={isOver ? 'accent' : 'text'}>
          {isOver ? `+${formatDuration(-remainingSeconds)}` : formatDuration(remainingSeconds)}
        </ThemedText>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('rest.subtractLabel')}
        onPress={() => onAdjust(-15)}
        style={[styles.button, { backgroundColor: theme.backgroundSelected }]}>
        <ThemedText type="smallBold">−15</ThemedText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('rest.addLabel')}
        onPress={() => onAdjust(15)}
        style={[styles.button, { backgroundColor: theme.backgroundSelected }]}>
        <ThemedText type="smallBold">+15</ThemedText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={onSkip}
        style={[styles.button, { backgroundColor: theme.accent }]}>
        <ThemedText type="smallBold" themeColor="textOnAccent">
          {t('rest.skip')}
        </ThemedText>
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    marginBottom: Spacing.three,
  },
  texts: { flex: 1 },
  button: {
    minWidth: 48,
    minHeight: 44,
    paddingHorizontal: Spacing.two,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
