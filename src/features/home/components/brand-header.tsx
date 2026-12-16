import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';

type BrandHeaderProps = { onOpenSettings: () => void };

export function BrandHeader({ onOpenSettings }: BrandHeaderProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('settings.title')}
        onPress={onOpenSettings}
        hitSlop={8}
        style={styles.settings}>
        <Icon name={Icons.settings} size={24} color="textSecondary" />
      </Pressable>
      <View style={styles.brand} accessible accessibilityRole="header" accessibilityLabel="Trainly">
        <Icon name={Icons.dumbbell} size={28} color="accent" />
        <ThemedText style={styles.wordmark}>
          Train
          <ThemedText themeColor="accent" style={styles.wordmark}>
            ly
          </ThemedText>
        </ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {t('home.tagline')}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.one },
  settings: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  wordmark: { fontSize: 32, lineHeight: 38, fontWeight: 800, fontStyle: 'italic' },
});
