import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import type { Id } from '@/domain/ids';
import { useTheme } from '@/hooks/use-theme';

import { exerciseArtFor } from '../exercise-art';

type ExerciseMediaProps = {
  exerciseId: Id;
  exerciseName: string;
  /** False pauses the animation (e.g. a carousel page that is out of view). */
  isActive?: boolean;
};

const frameMs = 700;
const fadeMs = 200;

/**
 * Technique art of an exercise (16:9), bundled with the app: line art in the text colour,
 * cycling through the movement's frames. Without any art, a placeholder.
 */
export function ExerciseMedia({ exerciseId, exerciseName, isActive = true }: ExerciseMediaProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const frames = exerciseArtFor(exerciseId);
  if (!frames) {
    return <Placeholder exerciseName={exerciseName} />;
  }
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('exerciseMedia.artLabel', { name: exerciseName })}
      style={[styles.frame, { backgroundColor: theme.backgroundSelected }]}>
      <Frames frames={frames} isActive={isActive} tintColor={theme.text} />
    </View>
  );
}

/** Crossfades through the frames in a loop. With Reduce Motion, the last frame stays still. */
function Frames({
  frames,
  isActive,
  tintColor,
}: {
  frames: readonly number[];
  isActive: boolean;
  tintColor: string;
}) {
  const reduceMotion = useReducedMotion();
  const animates = frames.length > 1 && isActive && !reduceMotion;
  const last = frames.length - 1;
  const [shown, setShown] = useState(last);

  useEffect(() => {
    if (!animates) {
      setShown(last);
      return;
    }
    setShown(0);
    const timer = setInterval(() => {
      setShown((current) => (current + 1) % frames.length);
    }, frameMs);
    return () => clearInterval(timer);
  }, [animates, frames.length, last]);

  return frames.map((source, index) => (
    <FadingFrame
      key={index}
      source={source}
      tintColor={tintColor}
      isShown={index === shown}
      animated={animates}
    />
  ));
}

function FadingFrame({
  source,
  tintColor,
  isShown,
  animated,
}: {
  source: number;
  tintColor: string;
  isShown: boolean;
  animated: boolean;
}) {
  const opacity = useRef(new Animated.Value(isShown ? 1 : 0)).current;

  useEffect(() => {
    if (!animated) {
      opacity.setValue(isShown ? 1 : 0);
      return;
    }
    const fade = Animated.timing(opacity, {
      toValue: isShown ? 1 : 0,
      duration: fadeMs,
      useNativeDriver: true,
    });
    fade.start();
    return () => fade.stop();
  }, [animated, isShown, opacity]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
      <Image source={source} contentFit="contain" tintColor={tintColor} style={styles.image} />
    </Animated.View>
  );
}

function Placeholder({ exerciseName }: { exerciseName: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('exerciseMedia.placeholderLabel', { name: exerciseName })}
      style={[styles.frame, styles.placeholder, { backgroundColor: theme.backgroundSelected }]}>
      <View style={[styles.play, { borderColor: `${theme.accent}80` }]}>
        <Icon name={Icons.play} size={22} color="accent" />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {t('exerciseMedia.noArt')}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: Radius.medium,
    overflow: 'hidden',
  },
  image: {
    position: 'absolute',
    top: Spacing.two,
    right: Spacing.two,
    bottom: Spacing.two,
    left: Spacing.two,
  },
  placeholder: { alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  play: {
    width: 52,
    height: 52,
    borderRadius: Radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
