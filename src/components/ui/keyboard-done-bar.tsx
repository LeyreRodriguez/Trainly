import { useTranslation } from 'react-i18next';
import { InputAccessoryView, Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Give this to a TextInput's `inputAccessoryViewID` to show the bar above its keyboard. */
export const keyboardDoneBarId = 'keyboard-done-bar';

/**
 * iOS number pads have no return key, and in multiline fields return adds a line, so the
 * keyboard had no way to close. This bar puts a "Listo" button on top of it.
 * Render it once per screen or modal; on Android (which has its own key) it renders nothing.
 */
export function KeyboardDoneBar() {
  const { t } = useTranslation();
  const theme = useTheme();
  if (Platform.OS !== 'ios') {
    return null;
  }
  return (
    <InputAccessoryView nativeID={keyboardDoneBarId}>
      <View style={[styles.bar, { backgroundColor: theme.backgroundElement }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.closeKeyboard')}
          onPress={Keyboard.dismiss}
          hitSlop={8}
          style={styles.button}>
          <ThemedText type="smallBold" themeColor="accent">
            {t('common.done')}
          </ThemedText>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: Spacing.three },
  button: { minHeight: 44, minWidth: 64, alignItems: 'flex-end', justifyContent: 'center' },
});
