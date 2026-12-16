import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icons } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { recoveryStatus, type RecoveryStatus, type RecoveryTip } from '@/domain/recovery';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';

import { MuscleRecoveryRow } from '../components/muscle-recovery-row';
import { RecoveryRing } from '../components/recovery-ring';
import { formatTrainedAgo, levelColor } from '../format';
import { useRecovery } from '../hooks/use-recovery';

export default function RecoveryScreen() {
  const { t } = useTranslation();
  const tabBarInset = useTabBarInset();
  const theme = useTheme();
  const { state, reload } = useRecovery();

  function renderContent() {
    switch (state.status) {
      case 'loading':
        return <ActivityIndicator color={theme.accent} style={styles.status} />;
      case 'error':
        return (
          <View style={styles.status}>
            <ThemedText>{t('recovery.loadError')}</ThemedText>
            <Button variant="ghost" label={t('train.retry')} onPress={() => void reload()} />
          </View>
        );
      case 'ready': {
        const status = recoveryStatus(state.sets, state.workoutStarts, state.loadedAt);
        if (status.muscles.length === 0) {
          return (
            <Card>
              <ThemedText type="smallBold">{t('recovery.empty')}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t('recovery.emptyHint')}
              </ThemedText>
            </Card>
          );
        }
        return <RecoveryContent status={status} now={state.loadedAt} />;
      }
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScreenHeader title={t('screens.recovery')} />
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: tabBarInset + Spacing.four }]}
          showsVerticalScrollIndicator={false}>
          {renderContent()}
          <ThemedText type="small" themeColor="textSecondary" style={styles.disclaimer}>
            {t('recovery.disclaimer')}
          </ThemedText>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function RecoveryContent({ status, now }: { status: RecoveryStatus; now: Date }) {
  const { t } = useTranslation();
  const theme = useTheme();

  function tipText(tip: RecoveryTip): string {
    switch (tip.kind) {
      case 'restDay':
        return t('recovery.tips.restDay', { count: tip.days });
      case 'avoid':
        return t('recovery.tips.avoid', {
          name: t(`muscleGroups.${tip.muscleGroup}`),
          ago: formatTrainedAgo(tip.lastTrainedAt, now, t),
        });
      case 'ready':
        return t('recovery.tips.ready', { name: t(`muscleGroups.${tip.muscleGroup}`) });
    }
  }

  const tipIcon = { restDay: Icons.timer, avoid: Icons.flame, ready: Icons.checkCircle };

  return (
    <>
      <Card style={styles.hero}>
        <ThemedText type="smallBold" accessibilityRole="header">
          {t('recovery.currentState')}
        </ThemedText>
        <RecoveryRing percent={status.overallPercent} level={status.level} />
        <View style={styles.loadRow}>
          <ThemedText type="small" themeColor="textSecondary">
            {t('recovery.muscleLoad')}
          </ThemedText>
          <ThemedText type="smallBold" style={{ color: theme[levelColor[status.level]] }}>
            {t(`recovery.levels.${status.level}`)}
          </ThemedText>
        </View>
      </Card>

      <ThemedText type="smallBold" accessibilityRole="header">
        {t('recovery.byMuscle')}
      </ThemedText>
      <Card style={styles.muscles}>
        {status.muscles.map((muscle) => (
          <MuscleRecoveryRow key={muscle.muscleGroup} muscle={muscle} now={now} />
        ))}
      </Card>

      {status.tips.length > 0 && (
        <>
          <ThemedText type="smallBold" accessibilityRole="header">
            {t('recovery.tipsTitle')}
          </ThemedText>
          <Card style={styles.tips}>
            {status.tips.map((tip) => (
              <View key={tip.kind} style={styles.tip} accessible>
                <IconBadge name={tipIcon[tip.kind]} size={36} />
                <ThemedText type="small" style={styles.tipText}>
                  {tipText(tip)}
                </ThemedText>
              </View>
            ))}
          </Card>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  content: { gap: Spacing.three },
  status: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.five },
  hero: { alignItems: 'center', gap: Spacing.three },
  loadRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'baseline' },
  muscles: { gap: Spacing.three },
  tips: { gap: Spacing.three },
  tip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  tipText: { flex: 1 },
  disclaimer: { textAlign: 'center' },
});
