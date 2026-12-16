import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomTabInset } from '@/constants/theme';

/**
 * Space the tab bar covers at the bottom of a tab screen: the bar itself plus the
 * home-indicator area under it. Screens run behind the bar, so the end of a list needs at
 * least this much padding (plus some air) to be fully visible when scrolled to the bottom.
 */
export function useTabBarInset(): number {
  return useSafeAreaInsets().bottom + BottomTabInset;
}
