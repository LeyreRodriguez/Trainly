import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconName, Icons } from './icon';

type MoveButtonsProps = {
  /** Already translated, for the accessibility labels. */
  itemName: string;
  /** Missing when the item is already first. */
  onMoveUp?: () => void;
  /** Missing when the item is already last. */
  onMoveDown?: () => void;
  /** Horizontal for items laid out side by side (the workout carousel): ← →. */
  direction?: 'vertical' | 'horizontal';
};

/** ↑ ↓ (or ← →) buttons to change an item's place in a list. Each is disabled at its end. */
export function MoveButtons({
  itemName,
  onMoveUp,
  onMoveDown,
  direction = 'vertical',
}: MoveButtonsProps) {
  const { t } = useTranslation();
  const horizontal = direction === 'horizontal';
  return (
    <View style={styles.container}>
      <MoveButton
        icon={horizontal ? Icons.arrowLeft : Icons.arrowUp}
        label={
          horizontal
            ? t('common.moveEarlier', { name: itemName })
            : t('common.moveUp', { name: itemName })
        }
        onPress={onMoveUp}
      />
      <MoveButton
        icon={horizontal ? Icons.arrowRight : Icons.arrowDown}
        label={
          horizontal
            ? t('common.moveLater', { name: itemName })
            : t('common.moveDown', { name: itemName })
        }
        onPress={onMoveDown}
      />
    </View>
  );
}

type MoveButtonProps = {
  icon: IconName;
  label: string;
  onPress?: () => void;
};

function MoveButton({ icon, label, onPress }: MoveButtonProps) {
  const theme = useTheme();
  const disabled = onPress === undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: theme.backgroundSelected },
        disabled && styles.disabled,
      ]}>
      <Icon name={icon} size={18} color="text" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', gap: 8 },
  button: {
    width: 44,
    height: 44,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.35 },
});
