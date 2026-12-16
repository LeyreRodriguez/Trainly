import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';

import { GeneralTab } from '../components/general-tab';
import { CardioTab } from '../components/cardio-tab';
import { StrengthTab } from '../components/strength-tab';
import { useCompletedSessions } from '../hooks/use-completed-sessions';

export default function ProgressScreen() {
  const { t } = useTranslation();
  const tabBarInset = useTabBarInset();
  const theme = useTheme();
  const { state, reload } = useCompletedSessions();
  const [tab, setTab] = useState<'general' | 'strength' | 'cardio'>('general');

  function renderContent() {
    switch (state.status) {
      case 'loading':
        return <ActivityIndicator color={theme.accent} style={styles.status} />;
      case 'error':
        return (
          <View style={styles.status}>
            <ThemedText>{t('progress.loadError')}</ThemedText>
            <Button variant="ghost" label={t('train.retry')} onPress={() => void reload()} />
          </View>
        );
      case 'ready':
        if (state.sessions.length === 0) {
          return (
            <Card>
              <ThemedText type="smallBold">{t('progress.empty')}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t('progress.emptyHint')}
              </ThemedText>
            </Card>
          );
        }
        switch (tab) {
          case 'general':
            return <GeneralTab sessions={state.sessions} now={new Date()} />;
          case 'strength':
            return <StrengthTab sessions={state.sessions} />;
          case 'cardio':
            return <CardioTab sessions={state.sessions} now={new Date()} />;
        }
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScreenHeader title={t('screens.progress')} />
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: tabBarInset + Spacing.four }]}
          showsVerticalScrollIndicator={false}>
          <SegmentedControl
            options={[
              { value: 'general', label: t('progress.general') },
              { value: 'strength', label: t('progress.strength') },
              { value: 'cardio', label: t('progress.cardio') },
            ]}
            value={tab}
            onChange={setTab}
          />
          {renderContent()}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  content: { gap: Spacing.three },
  status: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.five },
});
