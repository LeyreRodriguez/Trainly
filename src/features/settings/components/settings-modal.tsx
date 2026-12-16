import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Modal, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, Icons } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Radius, Spacing } from '@/constants/theme';
import { type Backup, summarizeBackup } from '@/domain/backup';
import { useTheme } from '@/hooks/use-theme';

import { type ParsedImport, useBackup } from '../hooks/use-backup';

type SettingsModalProps = {
  visible: boolean;
  onClose: () => void;
  /** Called after an import, so the screens behind reload their data. */
  onDataReplaced: () => void;
};

/** Ajustes: backup of all your data (export and import). */
export function SettingsModal({ visible, onClose, onDataReplaced }: SettingsModalProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { isBusy, exportJson, parse, parseSafetyBackup, replaceWith } = useBackup();
  const [importText, setImportText] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  async function handleExport() {
    setIsExporting(true);
    try {
      await Share.share({ title: t('settings.backupTitle'), message: await exportJson() });
    } catch {
      console.error('Failed to export backup');
      Alert.alert(t('settings.errors.exportFailed'));
    } finally {
      setIsExporting(false);
    }
  }

  async function handleImport(parsed: Promise<ParsedImport>) {
    const result = await parsed;
    if (!result.ok) {
      Alert.alert(t('settings.importErrorTitle'), t(`settings.errors.${result.error}`));
      return;
    }
    confirmReplace(result.backup);
  }

  function confirmReplace(backup: Backup) {
    const summary = summarizeBackup(backup);
    const date = new Date(summary.exportedAt).toLocaleString(i18n.language, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    Alert.alert(
      t('settings.confirmTitle'),
      [
        t('settings.summary.date', { date }),
        t('settings.summary.routines', { count: summary.routines }),
        t('settings.summary.workouts', { count: summary.completedWorkouts }),
        t('settings.summary.sets', { count: summary.loggedSets }),
        t('settings.summary.customExercises', { count: summary.customExercises }),
        t('settings.summary.plannedWorkouts', { count: summary.plannedWorkouts }),
        '',
        t('settings.confirmMessage'),
      ].join('\n'),
      [
        { text: t('planning.cancel'), style: 'cancel' },
        {
          text: t('settings.confirmReplace'),
          style: 'destructive',
          onPress: async () => {
            if (await replaceWith(backup)) {
              setImportText('');
              onDataReplaced();
              Alert.alert(t('settings.importDone'));
            } else {
              Alert.alert(t('settings.importErrorTitle'), t('settings.errors.importFailed'));
            }
          },
        },
      ],
    );
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ScreenHeader title={t('settings.title')} onBack={onClose} />
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <ThemedText type="smallBold" accessibilityRole="header">
              {t('settings.backupTitle')}
            </ThemedText>

            <Card style={styles.card}>
              <ThemedText type="smallBold">{t('settings.exportTitle')}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t('settings.exportHint')}
              </ThemedText>
              <Button
                label={t('settings.export')}
                icon={<Icon name={Icons.arrowUp} size={16} color="textOnAccent" />}
                isLoading={isExporting}
                onPress={() => void handleExport()}
              />
            </Card>

            <Card style={styles.card}>
              <ThemedText type="smallBold">{t('settings.importTitle')}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t('settings.importHint')}
              </ThemedText>
              <TextInput
                value={importText}
                onChangeText={setImportText}
                placeholder={t('settings.importPlaceholder')}
                placeholderTextColor={theme.textSecondary}
                accessibilityLabel={t('settings.importPlaceholder')}
                multiline
                autoCorrect={false}
                autoCapitalize="none"
                textAlignVertical="top"
                style={[
                  styles.importInput,
                  { color: theme.text, backgroundColor: theme.backgroundSelected },
                ]}
              />
              <Button
                variant="outline"
                label={t('settings.import')}
                icon={<Icon name={Icons.arrowDown} size={16} color="accent" />}
                isLoading={isBusy}
                disabled={importText.trim().length === 0}
                onPress={() => void handleImport(parse(importText))}
              />
            </Card>

            <Card style={styles.card}>
              <ThemedText type="smallBold">{t('settings.restoreTitle')}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t('settings.restoreHint')}
              </ThemedText>
              <Button
                variant="ghost"
                label={t('settings.restore')}
                isLoading={isBusy}
                onPress={() => void handleImport(parseSafetyBackup())}
              />
            </Card>
          </ScrollView>
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  content: { gap: Spacing.three, paddingBottom: Spacing.five },
  card: { gap: Spacing.two },
  importInput: {
    minHeight: 120,
    maxHeight: 200,
    borderRadius: Radius.small,
    padding: Spacing.two,
    fontSize: 13,
  },
});
