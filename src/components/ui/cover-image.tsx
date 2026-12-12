import { Image, type ImageSource } from 'expo-image';
import { type StyleProp, StyleSheet, type ImageStyle } from 'react-native';

import { Radius } from '@/constants/theme';

type CoverImageProps = {
  source: ImageSource;
  size?: number;
  style?: StyleProp<ImageStyle>;
};

/** Decorative photo: screen readers skip it. */
export function CoverImage({ source, size = 64, style }: CoverImageProps) {
  return (
    <Image
      source={source}
      contentFit="cover"
      transition={150}
      accessible={false}
      style={[styles.image, { width: size, height: size }, style]}
    />
  );
}

const styles = StyleSheet.create({
  image: { borderRadius: Radius.medium },
});
