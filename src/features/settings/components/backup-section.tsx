import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, Share, StyleSheet, TextInput } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { keyboardDoneBarId } from '@/components/ui/keyboard-done-bar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { type Backup, summarizeBackup } from '@/domain/backup';
import { useProfile } from '@/features/profile/profile-context';
import { useTheme } from '@/hooks/use-theme';

import { type ParsedImport, useBackup } from '../hooks/use-backup';

type BackupSectionProps = {
  /** Called after an import, so the screens behind reload their data. */
  onDataReplaced: () => void;
  /** Called after deleting all your data. */
  onDataDeleted: () => void;
};

/** Backup of all your data: export, import and undo the last import. Shown inside Ajustes. */
export function BackupSection({ onDataReplaced, onDataDeleted }: BackupSectionProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { isBusy, exportJson, parse, parseSafetyBackup, replaceWith, deleteAll } = useBackup();
  const { reload: reloadProfile } = useProfile();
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
        t('settings.summary.weeklyPlans', { count: summary.weeklyPlans }),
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

  /** Two steps, so a single mistaken tap never deletes anything. */
  function confirmDeleteAll() {
    Alert.alert(t('settings.deleteAll.title'), t('settings.deleteAll.message'), [
      { text: t('planning.cancel'), style: 'cancel' },
      {
        text: t('settings.deleteAll.continue'),
        style: 'destructive',
        onPress: () =>
          Alert.alert(
            t('settings.deleteAll.confirmTitle'),
            t('settings.deleteAll.confirmMessage'),
            [
              { text: t('planning.cancel'), style: 'cancel' },
              {
                text: t('settings.deleteAll.confirm'),
                style: 'destructive',
                onPress: async () => {
                  if (await deleteAll()) {
                    await reloadProfile();
                    onDataDeleted();
                    Alert.alert(t('settings.deleteAll.done'));
                  } else {
                    Alert.alert(t('settings.deleteAll.failed'));
                  }
                },
              },
            ],
          ),
      },
    ]);
  }

  return (
    <>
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
          inputAccessoryViewID={keyboardDoneBarId}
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

      <ThemedText type="smallBold" accessibilityRole="header">
        {t('settings.deleteAll.section')}
      </ThemedText>
      <Card style={styles.card}>
        <ThemedText type="small" themeColor="textSecondary">
          {t('settings.deleteAll.hint')}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityHint={t('settings.deleteAll.hint')}
          disabled={isBusy}
          onPress={confirmDeleteAll}
          style={styles.deleteRow}>
          <Icon name={Icons.trash} size={18} color="danger" />
          <ThemedText type="smallBold" themeColor="danger">
            {t('settings.deleteAll.button')}
          </ThemedText>
        </Pressable>
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  deleteRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 44 },
  importInput: {
    minHeight: 120,
    maxHeight: 200,
    borderRadius: Radius.small,
    padding: Spacing.two,
    fontSize: 13,
  },
});
