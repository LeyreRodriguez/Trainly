import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';

import { ProfileModal } from '@/features/profile/components/profile-modal';
import { useProfile } from '@/features/profile/profile-context';

import { BrandHeader } from '../components/brand-header';
import { GreetingCard } from '../components/greeting-card';
import { MotivationCard } from '../components/motivation-card';
import { NextSessionCard } from '../components/next-session-card';
import { SummaryGrid } from '../components/summary-grid';
import { useHomeSummary } from '../hooks/use-home-summary';

export default function HomeScreen() {
  const { t } = useTranslation();
  const tabBarInset = useTabBarInset();
  const theme = useTheme();
  const { state, reload } = useHomeSummary();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { profile } = useProfile();

  function renderContent() {
    switch (state.status) {
      case 'loading':
        return <ActivityIndicator color={theme.accent} style={styles.status} />;
      case 'error':
        return (
          <View style={styles.status}>
            <ThemedText>{t('home.loadError')}</ThemedText>
            <Button variant="ghost" label={t('train.retry')} onPress={() => void reload()} />
          </View>
        );
      case 'ready': {
        const { summary } = state;
        return (
          <>
            <NextSessionCard
              nextSession={summary.nextSession}
              inProgressRoutineName={summary.inProgressRoutineName}
            />
            <View style={styles.section}>
              <ThemedText type="smallBold" accessibilityRole="header" style={styles.sectionTitle}>
                {t('home.summaryTitle')}
              </ThemedText>
              <SummaryGrid week={summary.week} streakWeeks={summary.streakWeeks} />
            </View>
            <MotivationCard
              sessionsThisWeek={summary.week.sessions}
              weeklyGoal={profile.weeklyGoal}
            />
          </>
        );
      }
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: tabBarInset + Spacing.four }]}>
          <BrandHeader onOpenProfile={() => setIsProfileOpen(true)} />
          <GreetingCard now={new Date()} displayName={profile.displayName} />
          {renderContent()}
        </ScrollView>
      </SafeAreaView>
      <ProfileModal
        visible={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        onDataReplaced={() => void reload()}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  content: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
  },
  status: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.five },
  section: { gap: Spacing.two },
  sectionTitle: { fontSize: 18, lineHeight: 24 },
});
