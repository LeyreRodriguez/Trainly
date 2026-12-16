import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius } from '@/constants/theme';
import { initials } from '@/domain/profile';
import { useTheme } from '@/hooks/use-theme';

type ProfileAvatarProps = { displayName: string | null; size?: number };

/** Lime circle with your initials, or a person icon when there's no name. Decorative. */
export function ProfileAvatar({ displayName, size = 88 }: ProfileAvatarProps) {
  const theme = useTheme();
  const letters = initials(displayName);
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.circle, { width: size, height: size, backgroundColor: theme.accent }]}>
      {letters ? (
        <ThemedText
          themeColor="textOnAccent"
          style={{ fontSize: size * 0.36, lineHeight: size * 0.44, fontWeight: 800 }}>
          {letters}
        </ThemedText>
      ) : (
        <Icon name={Icons.person} size={size * 0.45} color="textOnAccent" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
});
