import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { CoverImage } from '@/components/ui/cover-image';
import { routineCoverImages } from '@/components/ui/cover-images';
import { Icon, Icons } from '@/components/ui/icon';
import { Chip } from '@/components/ui/chip';
import { ListRow } from '@/components/ui/list-row';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import { addDays, fromLocalDate, type LocalDate } from '@/domain/local-date';
import { type Weekday, weekdayOf, weekdays } from '@/domain/recurring-workout';
import type { Routine } from '@/domain/routine';
import { estimateRoutineMinutes } from '@/domain/training-summary';
import { useRoutineCovers } from '@/features/exercises/hooks/use-routine-covers';

type RoutinePickerModalProps = {
  visible: boolean;
  routines: Routine[];
  /** The day being planned: the weekly series starts on it. */
  date: LocalDate;
  /** `weekdays` is null for "only this day". */
  onPick: (routine: Routine, weekdays: Weekday[] | null) => void;
  onCreateRoutine: () => void;
  onClose: () => void;
};

export function RoutinePickerModal({
  visible,
  routines,
  date,
  onPick,
  onCreateRoutine,
  onClose,
}: RoutinePickerModalProps) {
  const { t } = useTranslation();
  const { i18n } = useTranslation();
  const coverFor = useRoutineCovers();
  const [repeat, setRepeat] = useState<'once' | 'weekly'>('once');
  const [selectedDays, setSelectedDays] = useState<Weekday[]>(() => [weekdayOf(date)]);
  const initials = t('calendar.weekdayInitials').split(',');
  // Long names for screen readers: 2026-12-14 was a Monday.
  const longName = (weekday: Weekday) =>
    new Intl.DateTimeFormat(i18n.language, { weekday: 'long' }).format(
      fromLocalDate(addDays('2026-12-14', weekday - 1)),
    );

  // Each time it opens: one-off, with the chosen day's weekday ready for "every week".
  useEffect(() => {
    if (visible) {
      setRepeat('once');
      setSelectedDays([weekdayOf(date)]);
    }
  }, [visible, date]);

  function toggleDay(weekday: Weekday) {
    setSelectedDays((current) =>
      current.includes(weekday) ? current.filter((day) => day !== weekday) : [...current, weekday],
    );
  }

  const repeatOptions = (
    <View style={styles.repeat}>
      <SegmentedControl
        options={[
          { value: 'once', label: t('calendar.onlyThisDay') },
          { value: 'weekly', label: t('calendar.everyWeek') },
        ]}
        value={repeat}
        onChange={setRepeat}
      />
      {repeat === 'weekly' && (
        <>
          <View style={styles.days}>
            {weekdays.map((weekday) => (
              <Chip
                key={weekday}
                label={initials[weekday - 1] ?? String(weekday)}
                accessibilityLabel={longName(weekday)}
                selected={selectedDays.includes(weekday)}
                onPress={() => toggleDay(weekday)}
              />
            ))}
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {selectedDays.length === 0
              ? t('calendar.pickWeekdays')
              : t('calendar.weeklyHint', {
                  days: [...selectedDays].sort().map(longName).join(', '),
                  date: new Intl.DateTimeFormat(i18n.language, {
                    day: 'numeric',
                    month: 'long',
                  }).format(fromLocalDate(date)),
                })}
          </ThemedText>
        </>
      )}
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ScreenHeader title={t('calendar.pickRoutine')} onBack={onClose} />
          {routines.length === 0 ? (
            <View style={styles.empty}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('calendar.noRoutines')}
              </ThemedText>
              <Button
                label={t('home.createRoutine')}
                icon={<Icon name={Icons.plus} size={16} color="textOnAccent" />}
                onPress={onCreateRoutine}
              />
            </View>
          ) : (
            <FlatList
              data={routines}
              keyExtractor={(routine) => routine.id}
              ListHeaderComponent={repeatOptions}
              contentContainerStyle={styles.list}
              renderItem={({ item }) => (
                <ListRow
                  title={item.name}
                  subtitle={`${t('home.estimatedMinutes', { minutes: estimateRoutineMinutes(item) })} • ${t('planning.exerciseCount', { count: item.exercises.length })}`}
                  leading={<CoverImage source={routineCoverImages[coverFor(item)]} />}
                  trailing={<Icon name={Icons.plus} color="accent" />}
                  onPress={() => onPick(item, repeat === 'weekly' ? selectedDays : null)}
                />
              )}
            />
          )}
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  list: { gap: Spacing.two, paddingVertical: Spacing.two },
  repeat: { gap: Spacing.two, paddingBottom: Spacing.two },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
});
