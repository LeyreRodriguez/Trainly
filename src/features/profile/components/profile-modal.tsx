import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Modal, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Icon, Icons } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { ListRow } from '@/components/ui/list-row';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { KeyboardDoneBar } from '@/components/ui/keyboard-done-bar';
import { Stepper } from '@/components/ui/stepper';
import { Radius, Spacing } from '@/constants/theme';
import {
  type LanguagePreference,
  maxDisplayNameLength,
  maxWeeklyGoal,
  minWeeklyGoal,
  type Profile,
  trainingLevels,
  type WeightUnit,
} from '@/domain/profile';
import { BackupSection } from '@/features/settings/components/backup-section';
import { useTheme } from '@/hooks/use-theme';

import { type UpdateProfileError, useProfile } from '../profile-context';
import { ProfileAvatar } from './profile-avatar';

type Page = 'main' | 'edit' | 'goals' | 'settings' | 'help';

type ProfileModalProps = {
  visible: boolean;
  onClose: () => void;
  /** Called after a backup import, so the screens behind reload their data. */
  onDataReplaced: () => void;
};

/** Perfil: your name and level, and from there your goals, history, settings and help. */
export function ProfileModal({ visible, onClose, onDataReplaced }: ProfileModalProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { profile, update } = useProfile();
  const [page, setPage] = useState<Page>('main');

  // Every time it opens, it starts on the main page.
  useEffect(() => {
    if (visible) {
      setPage('main');
    }
  }, [visible]);

  async function save(changes: Partial<Profile>): Promise<boolean> {
    const error = await update(changes);
    if (error) {
      showError(error);
      return false;
    }
    return true;
  }

  function showError(error: UpdateProfileError) {
    Alert.alert(t('profile.errorTitle'), t(`profile.errors.${error}`));
  }

  const titles: Record<Page, string> = {
    main: t('profile.title'),
    edit: t('profile.editTitle'),
    goals: t('profile.goals'),
    settings: t('settings.title'),
    help: t('profile.help'),
  };

  function renderPage() {
    switch (page) {
      case 'main':
        return (
          <MainPage
            profile={profile}
            onNavigate={setPage}
            onOpenHistory={() => {
              onClose();
              router.push('/progress/history');
            }}
          />
        );
      case 'edit':
        return (
          <EditPage
            profile={profile}
            onSave={async (changes) => {
              if (await save(changes)) {
                setPage('main');
              }
            }}
          />
        );
      case 'goals':
        return <GoalsPage profile={profile} onChange={(changes) => void save(changes)} />;
      case 'settings':
        return (
          <SettingsPage
            profile={profile}
            onChange={(changes) => void save(changes)}
            onDataReplaced={onDataReplaced}
            onDataDeleted={() => {
              onDataReplaced();
              onClose();
            }}
          />
        );
      case 'help':
        return <HelpPage />;
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={page === 'main' ? onClose : () => setPage('main')}>
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ScreenHeader
            title={titles[page]}
            onBack={page === 'main' ? onClose : () => setPage('main')}
          />
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets>
            {renderPage()}
          </ScrollView>
          <KeyboardDoneBar />
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

function MainPage({
  profile,
  onNavigate,
  onOpenHistory,
}: {
  profile: Profile;
  onNavigate: (page: Page) => void;
  onOpenHistory: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const level = t(`profile.levels.${profile.trainingLevel}`);

  return (
    <>
      <View style={styles.hero}>
        <ProfileAvatar displayName={profile.displayName} />
        <ThemedText style={styles.name} accessibilityRole="header">
          {profile.displayName ?? t('profile.noName')}
        </ThemedText>
        <View
          style={styles.level}
          accessible
          accessibilityLabel={t('profile.levelLabel', { level })}>
          <Icon name={Icons.star} size={14} color="accent" />
          <ThemedText type="small" themeColor="textSecondary">
            {level}
          </ThemedText>
        </View>
        <Button
          variant="ghost"
          label={t('profile.editTitle')}
          icon={<Icon name={Icons.pencil} size={14} color="accent" />}
          onPress={() => onNavigate('edit')}
        />
      </View>

      <View style={styles.rows}>
        <ListRow
          title={t('profile.goals')}
          subtitle={t('profile.goalSummary', { count: profile.weeklyGoal })}
          leading={<IconBadge name={Icons.trophy} size={40} />}
          onPress={() => onNavigate('goals')}
        />
        <ListRow
          title={t('profile.history')}
          subtitle={t('profile.historyHint')}
          leading={<IconBadge name={Icons.calendar} size={40} />}
          onPress={onOpenHistory}
        />
        <ListRow
          title={t('settings.title')}
          subtitle={t('profile.settingsHint')}
          leading={<IconBadge name={Icons.settings} size={40} />}
          onPress={() => onNavigate('settings')}
        />
        <ListRow
          title={t('profile.help')}
          subtitle={t('profile.helpHint')}
          leading={<IconBadge name={Icons.info} size={40} />}
          onPress={() => onNavigate('help')}
        />
      </View>

      <View
        style={[
          styles.motivation,
          { backgroundColor: `${theme.accent}1A`, borderColor: `${theme.accent}40` },
        ]}>
        <Icon name={Icons.flame} size={24} color="accent" />
        <ThemedText type="smallBold" style={styles.motivationText}>
          {t('profile.keepGoing')}
        </ThemedText>
      </View>
    </>
  );
}

function EditPage({
  profile,
  onSave,
}: {
  profile: Profile;
  onSave: (changes: Partial<Profile>) => Promise<void>;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [name, setName] = useState(profile.displayName ?? '');
  const [level, setLevel] = useState(profile.trainingLevel);

  return (
    <>
      <View style={styles.section}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t('profile.name')}
        </ThemedText>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={t('profile.namePlaceholder')}
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel={t('profile.name')}
          returnKeyType="done"
          maxLength={maxDisplayNameLength}
          autoCapitalize="words"
          style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        />
        <ThemedText type="small" themeColor="textSecondary">
          {t('profile.nameHint')}
        </ThemedText>
      </View>
      <View style={styles.section}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t('profile.level')}
        </ThemedText>
        <View style={styles.chips}>
          {trainingLevels.map((option) => (
            <Chip
              key={option}
              label={t(`profile.levels.${option}`)}
              selected={level === option}
              onPress={() => setLevel(option)}
            />
          ))}
        </View>
      </View>
      <Button
        fullWidth
        label={t('planning.save')}
        onPress={() => void onSave({ displayName: name, trainingLevel: level })}
      />
    </>
  );
}

function GoalsPage({
  profile,
  onChange,
}: {
  profile: Profile;
  onChange: (changes: Partial<Profile>) => void;
}) {
  const { t } = useTranslation();
  return (
    <Card style={styles.card}>
      <Stepper
        label={t('profile.weeklyGoal')}
        value={profile.weeklyGoal}
        min={minWeeklyGoal}
        max={maxWeeklyGoal}
        formatValue={(value) => t('profile.goalValue', { count: value })}
        onChange={(weeklyGoal) => onChange({ weeklyGoal })}
      />
      <ThemedText type="small" themeColor="textSecondary">
        {t('profile.weeklyGoalHint')}
      </ThemedText>
    </Card>
  );
}

function SettingsPage({
  profile,
  onChange,
  onDataReplaced,
  onDataDeleted,
}: {
  profile: Profile;
  onChange: (changes: Partial<Profile>) => void;
  onDataReplaced: () => void;
  onDataDeleted: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Card style={styles.card}>
        <ThemedText type="smallBold">{t('settings.language')}</ThemedText>
        <SegmentedControl<LanguagePreference>
          options={[
            { value: 'system', label: t('settings.languages.system') },
            { value: 'es', label: 'Español' },
            { value: 'en', label: 'English' },
          ]}
          value={profile.language}
          onChange={(language) => onChange({ language })}
        />
      </Card>
      <Card style={styles.card}>
        <ThemedText type="smallBold">{t('settings.units')}</ThemedText>
        <SegmentedControl<WeightUnit>
          options={[
            { value: 'kg', label: t('settings.unitOptions.kg') },
            { value: 'lb', label: t('settings.unitOptions.lb') },
          ]}
          value={profile.weightUnit}
          onChange={(weightUnit) => onChange({ weightUnit })}
        />
        <ThemedText type="small" themeColor="textSecondary">
          {t('settings.unitsHint')}
        </ThemedText>
      </Card>
      <BackupSection onDataReplaced={onDataReplaced} onDataDeleted={onDataDeleted} />
    </>
  );
}

const artLicenceUrl = 'https://creativecommons.org/licenses/by-sa/4.0/';

function HelpPage() {
  const { t } = useTranslation();
  const version = Constants.expoConfig?.version ?? '–';
  const topics = ['recovery', 'oneRepMax', 'volume', 'data'] as const;
  return (
    <>
      {topics.map((topic) => (
        <Card key={topic} style={styles.card}>
          <ThemedText type="smallBold" accessibilityRole="header">
            {t(`profile.helpTopics.${topic}.title`)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t(`profile.helpTopics.${topic}.text`)}
          </ThemedText>
        </Card>
      ))}
      <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
        {t('profile.disclaimer')}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
        {t('profile.version', { version })}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
        {t('profile.artCredit')}
      </ThemedText>
      <ThemedText
        type="small"
        themeColor="accent"
        accessibilityRole="link"
        onPress={() => void Linking.openURL(artLicenceUrl)}
        style={styles.centered}>
        {t('profile.artCreditLink')}
      </ThemedText>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  content: { gap: Spacing.three, paddingBottom: Spacing.five },
  hero: { alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.two },
  name: { fontSize: 24, lineHeight: 30, fontWeight: 700, textAlign: 'center' },
  level: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  rows: { gap: Spacing.two },
  motivation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.large,
    borderWidth: 1,
  },
  motivationText: { flex: 1 },
  section: { gap: Spacing.two },
  input: {
    minHeight: 48,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  card: { gap: Spacing.two },
  centered: { textAlign: 'center' },
});
