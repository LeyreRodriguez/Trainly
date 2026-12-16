import type { TFunction } from 'i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import type { Id } from '@/domain/ids';
import { useTheme } from '@/hooks/use-theme';

/** How many times each exercise appears in a list of routine or workout exercises. */
export function countByExercise(items: readonly { exerciseId: Id }[]): ReadonlyMap<Id, number> {
  const counts = new Map<Id, number>();
  for (const { exerciseId } of items) {
    counts.set(exerciseId, (counts.get(exerciseId) ?? 0) + 1);
  }
  return counts;
}

/** "Añadir Sentadilla", or "…, ya está 2 veces" when it's already there. */
export function addLabel(name: string, count: number, t: TFunction): string {
  return count > 0
    ? t('planning.addAgainNamed', { name, count })
    : t('planning.addExerciseNamed', { name });
}

/** The + of an exercise picker, with "×2" next to it when it's already added. */
export function AddExerciseButton({ count }: { count: number }) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {count > 0 && (
        <ThemedText type="smallBold" themeColor="accent">
          ×{count}
        </ThemedText>
      )}
      <View style={[styles.circle, { backgroundColor: theme.accent }]}>
        <Icon name={Icons.plus} size={18} color="textOnAccent" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  circle: {
    width: 32,
    height: 32,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
