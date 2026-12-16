import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Icons } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { exerciseArtFor } from '../exercise-art';

type ExerciseThumbnailProps = {
  /** Without one (or without art for it), a dumbbell icon. */
  exerciseId?: string;
  size?: number;
};

/**
 * Small still of an exercise's technique art (its last frame) for lists. Decorative: the
 * row already says the exercise's name.
 */
export function ExerciseThumbnail({ exerciseId, size = 64 }: ExerciseThumbnailProps) {
  const theme = useTheme();
  const frames = exerciseId ? exerciseArtFor(exerciseId) : null;
  if (!frames) {
    return <IconBadge name={Icons.dumbbell} size={size} radius={Radius.medium} />;
  }
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.box,
        { width: size, height: size, backgroundColor: theme.backgroundSelected },
      ]}>
      <Image
        source={frames[frames.length - 1]}
        contentFit="contain"
        tintColor={theme.text}
        style={styles.image}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: Radius.medium, overflow: 'hidden', padding: 4 },
  image: { flex: 1 },
});
