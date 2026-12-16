import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import type { CompletedSession } from '@/domain/progress';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';

import { SessionRow } from '../components/session-row';
import { useCompletedSessions } from '../hooks/use-completed-sessions';

type MonthSection = { key: string; title: string; data: CompletedSession[] };

/** Groups sessions (newest first) by the local month they started in. */
function groupByMonth(sessions: readonly CompletedSession[], locale: string): MonthSection[] {
  const format = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
  const sections: MonthSection[] = [];
  for (const session of sessions) {
    const date = new Date(session.startedAt);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const last = sections[sections.length - 1];
    if (last?.key === key) {
      last.data.push(session);
    } else {
      const title = format.format(date);
      sections.push({
        key,
        title: title.charAt(0).toLocaleUpperCase(locale) + title.slice(1),
        data: [session],
      });
    }
  }
  return sections;
}

/** Every finished workout, grouped by month. */
export default function HistoryScreen() {
  const { t, i18n } = useTranslation();
  const tabBarInset = useTabBarInset();
  const theme = useTheme();
  const router = useRouter();
  const { state, reload } = useCompletedSessions();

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
        return (
          <SectionList
            sections={groupByMonth(state.sessions, i18n.language)}
            keyExtractor={(session) => session.id}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={[styles.list, { paddingBottom: tabBarInset + Spacing.four }]}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={
              <ThemedText type="small" themeColor="textSecondary">
                {t('progress.empty')}
              </ThemedText>
            }
            renderSectionHeader={({ section }) => (
              <View style={styles.sectionHeader}>
                <ThemedText type="smallBold" accessibilityRole="header">
                  {section.title}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {t('progress.sessionCount', { count: section.data.length })}
                </ThemedText>
              </View>
            )}
            renderItem={({ item }) => (
              <SessionRow
                session={item}
                onPress={() =>
                  router.push({
                    pathname: '/progress/session/[sessionId]',
                    params: { sessionId: item.id },
                  })
                }
              />
            )}
          />
        );
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScreenHeader title={t('progress.history')} onBack={() => router.back()} />
        {renderContent()}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  status: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.five },
  list: {},
  separator: { height: Spacing.two },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
});
