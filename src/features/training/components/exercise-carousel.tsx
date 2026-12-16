import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import type { SessionExercise } from '@/domain/workout-session';
import { ExerciseMedia } from '@/features/exercises/components/exercise-media';
import { useTheme } from '@/hooks/use-theme';
import { formatExerciseEquipment, formatExerciseName } from '@/lib/i18n/exercise-name';

import { exerciseCompletion } from '../workout-progress';

type ExerciseCarouselProps = {
  exercises: SessionExercise[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  /** The exercise's sets and controls, shown under its video and name on the same page. */
  renderDetail: (exercise: SessionExercise, index: number) => ReactNode;
};

/**
 * Today's exercises as one card: the position and dots stay on top, and below them each
 * exercise is a full page (video, name, sets…) that you swipe sideways. Every page stays
 * mounted, so values typed but not logged yet survive swiping away.
 */
export function ExerciseCarousel({
  exercises,
  selectedIndex,
  onSelect,
  renderDetail,
}: ExerciseCarouselProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  /** Height of each page, so the card fits the page in view instead of the tallest one. */
  const [heights, setHeights] = useState<Record<string, number>>({});
  const selected = exercises[selectedIndex];

  const hasScrolled = useRef(false);

  // Follow selections made outside the swipe (dots, "Siguiente", a moved or removed exercise).
  // The first time it jumps without animation, to open where you left the workout.
  useEffect(() => {
    if (width > 0) {
      scrollRef.current?.scrollTo({ x: selectedIndex * width, animated: hasScrolled.current });
      hasScrolled.current = true;
    }
  }, [selectedIndex, width]);

  /** Called when a swipe settles (with or without momentum, which Android may skip). */
  function handleScrollEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (width === 0) {
      return;
    }
    const index = Math.round(event.nativeEvent.contentOffset.x / width);
    if (index !== selectedIndex && index >= 0 && index < exercises.length) {
      onSelect(index);
    }
  }

  return (
    <View
      style={[styles.card, { backgroundColor: theme.backgroundElement }]}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View style={styles.topBar}>
        <ThemedText type="small" themeColor="textSecondary">
          {t('train.position', { index: selectedIndex + 1, count: exercises.length })}
        </ThemedText>
        <View style={styles.dots}>
          {exercises.map((exercise, index) => {
            const isSelected = index === selectedIndex;
            const { isComplete } = exerciseCompletion(exercise);
            return (
              <Pressable
                key={exercise.id}
                accessibilityRole="button"
                accessibilityLabel={t('train.goToExercise', {
                  index: index + 1,
                  count: exercises.length,
                  name: formatExerciseName(exercise.exerciseName, t),
                })}
                accessibilityState={{ selected: isSelected }}
                onPress={() => onSelect(index)}
                hitSlop={8}
                style={styles.dotTarget}>
                <View
                  style={[
                    styles.dot,
                    {
                      width: isSelected ? 18 : 8,
                      backgroundColor: isSelected
                        ? theme.accent
                        : isComplete
                          ? `${theme.accent}80`
                          : theme.backgroundSelected,
                    },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      {width > 0 && (
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          // One page per swipe, snapping fast, even on a quick flick.
          decelerationRate="fast"
          disableIntervalMomentum
          directionalLockEnabled
          nestedScrollEnabled
          // Starts a horizontal drag even when the finger lands on a field or button.
          canCancelContentTouches
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          scrollEventThrottle={16}
          onMomentumScrollEnd={handleScrollEnd}
          style={selected && heights[selected.id] ? { height: heights[selected.id] } : undefined}
          contentContainerStyle={styles.pages}>
          {exercises.map((exercise, index) => {
            const isSelected = index === selectedIndex;
            const name = formatExerciseName(exercise.exerciseName, t);
            const equipment = formatExerciseEquipment(exercise.exerciseId, t);
            const { done, total, isComplete } = exerciseCompletion(exercise);
            return (
              <View
                key={exercise.id}
                style={[styles.page, { width }]}
                // Only the page in view is read by VoiceOver / TalkBack.
                accessibilityElementsHidden={!isSelected}
                importantForAccessibility={isSelected ? 'auto' : 'no-hide-descendants'}
                onLayout={(event) => {
                  const height = event.nativeEvent.layout.height;
                  setHeights((current) =>
                    current[exercise.id] === height
                      ? current
                      : { ...current, [exercise.id]: height },
                  );
                }}>
                <ExerciseMedia
                  exerciseId={exercise.exerciseId}
                  exerciseName={name}
                  isActive={isSelected}
                />
                <View
                  accessible
                  accessibilityRole="header"
                  accessibilityLabel={t('train.carouselPage', {
                    index: index + 1,
                    count: exercises.length,
                    name: equipment ? `${name}, ${equipment}` : name,
                    done,
                    total,
                  })}
                  style={styles.titleRow}>
                  <View style={styles.name}>
                    <ThemedText type="subtitle" numberOfLines={2}>
                      {name}
                    </ThemedText>
                    {equipment && (
                      <ThemedText type="small" themeColor="textSecondary">
                        {equipment}
                      </ThemedText>
                    )}
                  </View>
                  <View
                    style={[
                      styles.progress,
                      {
                        backgroundColor: isComplete
                          ? `${theme.accent}26`
                          : theme.backgroundSelected,
                      },
                    ]}>
                    {isComplete && <Icon name={Icons.check} size={14} color="accent" />}
                    <ThemedText
                      type="smallBold"
                      themeColor={isComplete ? 'accent' : 'textSecondary'}>
                      {t('train.setsDone', { done, total })}
                    </ThemedText>
                  </View>
                </View>
                {renderDetail(exercise, index)}
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.large, overflow: 'hidden' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingHorizontal: 12,
    paddingTop: Spacing.two,
  },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', flexShrink: 1 },
  dotTarget: { minWidth: 22, height: 28, alignItems: 'center', justifyContent: 'center' },
  dot: { height: 8, borderRadius: Radius.pill },
  pages: { alignItems: 'flex-start' },
  page: { padding: 12, gap: Spacing.three },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  name: { flex: 1, fontSize: 20, lineHeight: 26 },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
});
