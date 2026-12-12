import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';

export function BrandHeader() {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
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
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  wordmark: { fontSize: 32, lineHeight: 38, fontWeight: 800, fontStyle: 'italic' },
});
