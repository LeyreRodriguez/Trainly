import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

import { Icon, Icons } from './icon';

type ScreenHeaderProps = {
  title: string;
  onBack?: () => void;
  /** Right slot, e.g. an icon button. */
  action?: ReactNode;
};

export function ScreenHeader({ title, onBack, action }: ScreenHeaderProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.header}>
      <View style={styles.side}>
        {onBack && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            hitSlop={8}
            onPress={onBack}
            style={styles.iconButton}>
            <Icon name={Icons.chevronLeft} size={22} />
          </Pressable>
        )}
      </View>
      <ThemedText
        type="smallBold"
        accessibilityRole="header"
        style={styles.title}
        numberOfLines={1}>
        {title}
      </ThemedText>
      <View style={[styles.side, styles.right]}>{action}</View>
    </View>
  );
}

/** Round 44×44 icon button for the header's action slot. */
export function HeaderIconButton({
  icon,
  accessibilityLabel,
  onPress,
}: {
  icon: ReactNode;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={styles.iconButton}>
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { height: 56, flexDirection: 'row', alignItems: 'center' },
  side: { width: 44 },
  right: { alignItems: 'flex-end' },
  title: { flex: 1, textAlign: 'center', fontSize: 17 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
