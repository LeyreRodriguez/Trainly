import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Vibration, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Radius, Spacing } from '@/constants/theme';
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

  const elapsedSeconds = (now - rest.startedAt) / 1000;
  const remainingSeconds = Math.ceil(rest.targetSeconds - elapsedSeconds);
  const isOver = remainingSeconds <= 0;
  const progress = rest.targetSeconds > 0 ? Math.min(1, elapsedSeconds / rest.targetSeconds) : 1;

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
    <Card style={styles.card}>
      <View style={styles.top}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {isOver ? t('rest.ready') : t('rest.title')}
        </ThemedText>
        <ThemedText
          style={styles.time}
          themeColor={isOver ? 'accent' : 'text'}
          accessibilityRole="timer"
          accessibilityLiveRegion="polite">
          {isOver ? `+${formatDuration(-remainingSeconds)}` : formatDuration(remainingSeconds)}
        </ThemedText>
      </View>
      <View
        style={[styles.track, { backgroundColor: theme.backgroundSelected }]}
        importantForAccessibility="no">
        <View
          style={[styles.fill, { backgroundColor: theme.accent, width: `${progress * 100}%` }]}
        />
      </View>
      <View style={styles.actions}>
        <Chip
          label="−15"
          accessibilityLabel={t('rest.subtractLabel')}
          onPress={() => onAdjust(-15)}
        />
        <Chip label="+15" accessibilityLabel={t('rest.addLabel')} onPress={() => onAdjust(15)} />
        <View style={styles.spacer} />
        <Chip label={t('rest.skip')} selected onPress={onSkip} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.three },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  time: { fontSize: 28, lineHeight: 34, fontWeight: 700, fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  spacer: { flex: 1 },
});
