import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';

type ExerciseNotesProps = {
  notes: string;
  /** When the card is collapsed only the first two lines are shown. */
  isCollapsed: boolean;
};

/** The routine's details for an exercise (superset, tempo…), shown while training. */
export function ExerciseNotes({ notes, isCollapsed }: ExerciseNotesProps) {
  const { t } = useTranslation();

  return (
    <View accessible accessibilityLabel={t('train.notesLabel', { notes })} style={styles.container}>
      <Icon name={Icons.info} size={16} color="textSecondary" />
      <ThemedText
        type="small"
        themeColor="textSecondary"
        numberOfLines={isCollapsed ? 2 : undefined}
        style={styles.text}>
        {notes}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  text: { flex: 1 },
});
