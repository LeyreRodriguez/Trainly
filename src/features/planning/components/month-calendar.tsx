import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { buildMonthGrid, type CalendarMonth, type DayMarker } from '@/domain/calendar';
import { fromLocalDate, type LocalDate } from '@/domain/local-date';
import { useTheme } from '@/hooks/use-theme';

type MonthCalendarProps = {
  month: CalendarMonth;
  today: LocalDate;
  selectedDate: LocalDate;
  markers: ReadonlyMap<LocalDate, DayMarker>;
  onChangeMonth: (delta: number) => void;
  onSelectDate: (date: LocalDate, isInMonth: boolean) => void;
};

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}

export function MonthCalendar({
  month,
  today,
  selectedDate,
  markers,
  onChangeMonth,
  onSelectDate,
}: MonthCalendarProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const grid = buildMonthGrid(month);
  const weeks = Array.from({ length: 6 }, (_, week) => grid.slice(week * 7, week * 7 + 7));
  const title = capitalize(
    new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(
      new Date(month.year, month.month, 1),
    ),
  );
  const fullDate = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('calendar.previousMonth')}
          onPress={() => onChangeMonth(-1)}
          style={styles.navButton}>
          <Icon name={Icons.chevronLeft} />
        </Pressable>
        <ThemedText type="smallBold" style={styles.title} accessibilityRole="header">
          {title}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('calendar.nextMonth')}
          onPress={() => onChangeMonth(1)}
          style={styles.navButton}>
          <Icon name={Icons.chevronRight} />
        </Pressable>
      </View>

      <View style={styles.week} importantForAccessibility="no-hide-descendants">
        {t('calendar.weekdayInitials')
          .split(',')
          .map((initial, index) => (
            <ThemedText key={index} type="small" themeColor="textSecondary" style={styles.weekday}>
              {initial}
            </ThemedText>
          ))}
      </View>

      {weeks.map((days) => (
        <View key={days[0].date} style={styles.week}>
          {days.map(({ date, isInMonth }) => {
            const isToday = date === today;
            const isSelected = date === selectedDate;
            const marker = markers.get(date);
            const statusLabel =
              marker === 'done'
                ? t('calendar.dayDone')
                : marker === 'planned'
                  ? t('calendar.dayPlanned')
                  : null;
            return (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityLabel={[fullDate.format(fromLocalDate(date)), statusLabel]
                  .filter(Boolean)
                  .join(', ')}
                accessibilityState={{ selected: isSelected }}
                onPress={() => onSelectDate(date, isInMonth)}
                style={styles.day}>
                <View
                  style={[
                    styles.dayCircle,
                    isToday && { backgroundColor: theme.accent },
                    isSelected && !isToday && { borderColor: theme.accent },
                  ]}>
                  <ThemedText
                    type={isToday || isSelected ? 'smallBold' : 'small'}
                    themeColor={isToday ? 'textOnAccent' : isInMonth ? 'text' : 'textSecondary'}
                    style={!isInMonth && styles.outsideMonth}>
                    {Number(date.slice(8))}
                  </ThemedText>
                </View>
                <View
                  style={[
                    styles.dot,
                    marker === 'done' && { backgroundColor: theme.accent },
                    marker === 'planned' && { backgroundColor: theme.textSecondary },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.two },
  navButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontSize: 16 },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center' },
  day: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 2 },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outsideMonth: { opacity: 0.5 },
  dot: { width: 5, height: 5, borderRadius: Radius.pill },
});
