import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, Icons } from '@/components/ui/icon';
import { HeaderIconButton, ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import {
  addMonths,
  buildDayEvents,
  buildDayMarkers,
  type CalendarMonth,
  type DayEvent,
  monthOf,
} from '@/domain/calendar';
import { fromLocalDate, type LocalDate, toLocalDate } from '@/domain/local-date';
import type { Weekday } from '@/domain/recurring-workout';
import type { Routine } from '@/domain/routine';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';

import { DayEventRow } from '../components/day-event-row';
import { MonthCalendar } from '../components/month-calendar';
import { RoutinePickerModal } from '../components/routine-picker-modal';
import { usePlanningCalendar } from '../hooks/use-planning-calendar';

export default function PlanningScreen() {
  const { t, i18n } = useTranslation();
  const tabBarInset = useTabBarInset();
  const theme = useTheme();
  const router = useRouter();

  const today = toLocalDate(new Date());
  const [month, setMonth] = useState<CalendarMonth>(() => monthOf(new Date()));
  const [selectedDate, setSelectedDate] = useState<LocalDate>(today);
  const [isPicking, setIsPicking] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { state, reload, planWorkout, planWeekly, removePlannedWorkout, endWeeklySeries } =
    usePlanningCalendar(month);

  const dayName = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long' }).format(
    fromLocalDate(selectedDate),
  );
  const isPastDay = selectedDate < today;

  function goToToday() {
    setMonth(monthOf(new Date()));
    setSelectedDate(today);
  }

  function changeMonth(delta: number) {
    setMonth((current) => addMonths(current, delta));
  }

  function selectDate(date: LocalDate, isInMonth: boolean) {
    setSelectedDate(date);
    setActionError(null);
    if (!isInMonth) {
      setMonth(monthOf(fromLocalDate(date)));
    }
  }

  async function handlePick(routine: Routine, weekdays: Weekday[] | null) {
    setIsPicking(false);
    const error = weekdays
      ? await planWeekly(routine.id, weekdays, selectedDate)
      : await planWorkout(routine.id, selectedDate);
    setActionError(error ? t(`calendar.errors.${error}`) : null);
  }

  function showRemoveResult(ok: boolean) {
    setActionError(ok ? null : t('calendar.errors.removeFailed'));
  }

  function confirmRemove(event: Extract<DayEvent, { kind: 'planned' }>, name: string) {
    const plan = event.plannedWorkout;
    if (plan.recurringWorkoutId) {
      // A weekly day: take out just this one, or stop the series from here on.
      Alert.alert(
        t('calendar.removeTitle', { date: dayName }),
        t('calendar.removeWeeklyMessage', { name }),
        [
          { text: t('planning.cancel'), style: 'cancel' },
          {
            text: t('calendar.removeOnlyThisDay'),
            onPress: () => void removePlannedWorkout(plan).then(showRemoveResult),
          },
          {
            text: t('calendar.removeFromHereOn'),
            style: 'destructive',
            onPress: () => void endWeeklySeries(plan).then(showRemoveResult),
          },
        ],
      );
      return;
    }
    Alert.alert(
      t('calendar.removeTitle', { date: dayName }),
      t('calendar.removeMessage', { name }),
      [
        { text: t('planning.cancel'), style: 'cancel' },
        {
          text: t('calendar.removeConfirm'),
          style: 'destructive',
          onPress: () => {
            void removePlannedWorkout(plan).then(showRemoveResult);
          },
        },
      ],
    );
  }

  function renderDay() {
    switch (state.status) {
      case 'loading':
        return <ActivityIndicator color={theme.accent} style={styles.status} />;
      case 'error':
        return (
          <View style={styles.status}>
            <ThemedText>{t('calendar.loadError')}</ThemedText>
            <Button variant="ghost" label={t('train.retry')} onPress={() => void reload()} />
          </View>
        );
      case 'ready': {
        const { routines, plannedWorkouts, sessions } = state.data;
        const routinesById = new Map(routines.map((routine) => [routine.id, routine]));
        const events = buildDayEvents(selectedDate, plannedWorkouts, sessions);

        if (events.length === 0) {
          return (
            <Card>
              <ThemedText type="small" themeColor="textSecondary">
                {t('calendar.noEvents')}
              </ThemedText>
            </Card>
          );
        }

        return events.map((event) => {
          const routineId =
            event.kind === 'planned' ? event.plannedWorkout.routineId : event.session.routineId;
          const routine = routinesById.get(routineId) ?? null;
          const isPendingPlan = event.kind === 'planned' && event.session === null;
          return (
            <DayEventRow
              key={event.kind === 'planned' ? event.plannedWorkout.id : event.session.id}
              event={event}
              routine={routine}
              onPress={
                isPendingPlan && selectedDate === today
                  ? () => router.push({ pathname: '/train', params: { startRoutineId: routineId } })
                  : undefined
              }
              onLongPress={
                event.kind === 'planned' && isPendingPlan
                  ? () => confirmRemove(event, routine?.name ?? '')
                  : undefined
              }
            />
          );
        });
      }
    }
  }

  const markers =
    state.status === 'ready'
      ? buildDayMarkers(state.data.plannedWorkouts, state.data.sessions)
      : new Map();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScreenHeader
          title={t('screens.planning')}
          action={
            <HeaderIconButton
              accessibilityLabel={t('calendar.goToToday')}
              icon={<Icon name={Icons.calendar} size={22} color="accent" />}
              onPress={goToToday}
            />
          }
        />
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: tabBarInset + Spacing.four }]}>
          <MonthCalendar
            month={month}
            today={today}
            selectedDate={selectedDate}
            markers={markers}
            onChangeMonth={changeMonth}
            onSelectDate={selectDate}
          />

          <View style={styles.section}>
            <ThemedText type="smallBold" accessibilityRole="header" style={styles.sectionTitle}>
              {selectedDate === today
                ? t('calendar.todayEvents')
                : t('calendar.dayEvents', { date: dayName })}
            </ThemedText>
            {renderDay()}
          </View>

          {actionError && (
            <ThemedText type="small" themeColor="danger" accessibilityRole="alert">
              {actionError}
            </ThemedText>
          )}

          {!isPastDay && state.status === 'ready' && (
            <Button
              fullWidth
              label={t('calendar.addWorkout')}
              icon={<Icon name={Icons.plus} size={16} color="textOnAccent" />}
              onPress={() => setIsPicking(true)}
            />
          )}
        </ScrollView>
      </SafeAreaView>

      <RoutinePickerModal
        visible={isPicking}
        routines={state.status === 'ready' ? state.data.routines : []}
        date={selectedDate}
        onPick={(routine, weekdays) => void handlePick(routine, weekdays)}
        onCreateRoutine={() => {
          setIsPicking(false);
          router.push('/planning/new');
        }}
        onClose={() => setIsPicking(false)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  content: { gap: Spacing.four },
  status: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.four },
  section: { gap: Spacing.two },
  sectionTitle: { fontSize: 18, lineHeight: 24 },
});
