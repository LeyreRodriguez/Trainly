import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, Icons } from './icon';

type ListRowProps = {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  /** Defaults to a chevron when the row is pressable. */
  trailing?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
};

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  accessibilityLabel,
}: ListRowProps) {
  const theme = useTheme();
  const trailingContent =
    trailing ?? (onPress ? <Icon name={Icons.chevronRight} color="textSecondary" /> : null);

  const content = (
    <>
      {leading}
      <View style={styles.texts}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {title}
        </ThemedText>
        {subtitle && (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {subtitle}
          </ThemedText>
        )}
      </View>
      {trailingContent}
    </>
  );

  if (!onPress) {
    return (
      <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>{content}</View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
      ]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
    borderRadius: Radius.large,
  },
  texts: { flex: 1, gap: 2 },
});
