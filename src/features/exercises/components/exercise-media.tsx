import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ExerciseMediaProps = { exerciseName: string };

/**
 * Space for the technique video of an exercise (16:9). Until videos exist it shows a
 * placeholder; a video player will go here without changing the screens that use it.
 */
export function ExerciseMedia({ exerciseName }: ExerciseMediaProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('exerciseMedia.placeholderLabel', { name: exerciseName })}
      style={[styles.frame, { backgroundColor: theme.backgroundSelected }]}>
      <View style={[styles.play, { borderColor: `${theme.accent}80` }]}>
        <Icon name={Icons.play} size={22} color="accent" />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {t('exerciseMedia.comingSoon')}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  play: {
    width: 52,
    height: 52,
    borderRadius: Radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
