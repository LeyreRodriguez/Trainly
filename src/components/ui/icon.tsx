import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type IconName = SymbolViewProps['name'];

type IconProps = {
  /** SF Symbol on iOS, Material Symbol on Android and web. */
  name: IconName;
  size?: number;
  color?: ThemeColor;
};

export function Icon({ name, size = 20, color = 'text' }: IconProps) {
  const theme = useTheme();
  return <SymbolView name={name} size={size} tintColor={theme[color]} />;
}

/** Icons shared across screens, so every platform mapping lives in one place. */
export const Icons = {
  plus: { ios: 'plus', android: 'add', web: 'add' },
  minus: { ios: 'minus', android: 'remove', web: 'remove' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  trash: { ios: 'trash', android: 'delete', web: 'delete' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  timer: { ios: 'timer', android: 'timer', web: 'timer' },
  flame: { ios: 'flame.fill', android: 'local_fire_department', web: 'local_fire_department' },
  chart: { ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' },
  sessions: {
    ios: 'calendar.badge.checkmark',
    android: 'event_available',
    web: 'event_available',
  },
  trophy: { ios: 'trophy.fill', android: 'emoji_events', web: 'emoji_events' },
  arrowRight: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  arrowLeft: { ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' },
  play: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  circle: { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' },
  checkCircle: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  chevronDown: { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' },
  arrowUp: { ios: 'arrow.up', android: 'arrow_upward', web: 'arrow_upward' },
  arrowDown: { ios: 'arrow.down', android: 'arrow_downward', web: 'arrow_downward' },
  chevronLeft: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  dumbbell: { ios: 'dumbbell.fill', android: 'fitness_center', web: 'fitness_center' },
  pencil: { ios: 'pencil', android: 'edit', web: 'edit' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  settings: { ios: 'gearshape.fill', android: 'settings', web: 'settings' },
  star: { ios: 'star.fill', android: 'star', web: 'star' },
  person: { ios: 'person.fill', android: 'person', web: 'person' },
  repeat: { ios: 'repeat', android: 'repeat', web: 'repeat' },
} as const satisfies Record<string, IconName>;
