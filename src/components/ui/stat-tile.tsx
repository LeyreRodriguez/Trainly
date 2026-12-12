import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

import { Card } from './card';
import { type IconName } from './icon';
import { IconBadge } from './icon-badge';

type StatTileProps = {
  icon: IconName;
  value: string;
  label: string;
};

export function StatTile({ icon, value, label }: StatTileProps) {
  return (
    <Card style={styles.tile}>
      <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.content}>
        <IconBadge name={icon} size={36} />
        <ThemedText style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {label}
        </ThemedText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1 },
  content: { gap: Spacing.one },
  value: { fontSize: 24, lineHeight: 30, fontWeight: 700, marginTop: Spacing.one },
});
