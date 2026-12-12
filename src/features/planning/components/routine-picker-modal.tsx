import { useTranslation } from 'react-i18next';
import { FlatList, Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { CoverImage } from '@/components/ui/cover-image';
import { routineCoverImages } from '@/components/ui/cover-images';
import { Icon, Icons } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import type { Routine } from '@/domain/routine';
import { estimateRoutineMinutes } from '@/domain/training-summary';
import { useRoutineCovers } from '@/features/exercises/hooks/use-routine-covers';

type RoutinePickerModalProps = {
  visible: boolean;
  routines: Routine[];
  onPick: (routine: Routine) => void;
  onCreateRoutine: () => void;
  onClose: () => void;
};

export function RoutinePickerModal({
  visible,
  routines,
  onPick,
  onCreateRoutine,
  onClose,
}: RoutinePickerModalProps) {
  const { t } = useTranslation();
  const coverFor = useRoutineCovers();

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
              contentContainerStyle={styles.list}
              renderItem={({ item }) => (
                <ListRow
                  title={item.name}
                  subtitle={`${t('home.estimatedMinutes', { minutes: estimateRoutineMinutes(item) })} • ${t('planning.exerciseCount', { count: item.exercises.length })}`}
                  leading={<CoverImage source={routineCoverImages[coverFor(item)]} />}
                  trailing={<Icon name={Icons.plus} color="accent" />}
                  onPress={() => onPick(item)}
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
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
});
