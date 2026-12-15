import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import type { Routine } from '@/domain/routine';

/** Asks before deleting a routine. Shared by the routine editor and the routine list. */
export function useConfirmDeleteRoutine() {
  const { t } = useTranslation();

  return function confirmDeleteRoutine(routine: Routine, onConfirm: () => void) {
    Alert.alert(
      t('planning.deleteConfirmTitle', { name: routine.name }),
      t('planning.deleteConfirmMessage'),
      [
        { text: t('planning.cancel'), style: 'cancel' },
        { text: t('planning.deleteRoutine'), style: 'destructive', onPress: onConfirm },
      ],
    );
  };
}
