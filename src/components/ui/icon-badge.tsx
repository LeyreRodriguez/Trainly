import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native';

import { ThemedView } from '@/components/themed-view';

import { Icon, type IconName } from './icon';

type IconBadgeProps = {
  name: IconName;
  size?: number;
  /** Corner radius; defaults to a circle. */
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

export function IconBadge({ name, size = 40, radius, style }: IconBadgeProps) {
  return (
    <ThemedView
      type="backgroundSelected"
      style={[
        styles.badge,
        { width: size, height: size, borderRadius: radius ?? size / 2 },
        style,
      ]}>
      <Icon name={name} size={Math.round(size * 0.45)} color="accent" />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center' },
});
