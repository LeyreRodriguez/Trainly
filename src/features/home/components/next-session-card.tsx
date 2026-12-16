import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { homeHeroImage } from '@/components/ui/cover-images';
import { Icon, Icons } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { estimateRoutineMinutes, type NextSession } from '@/domain/training-summary';
import { useTheme } from '@/hooks/use-theme';

type NextSessionCardProps = {
  nextSession: NextSession | null;
  inProgressRoutineName: string | null;
};

export function NextSessionCard({ nextSession, inProgressRoutineName }: NextSessionCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const nextRoutine = nextSession?.routine ?? null;

  if (!inProgressRoutineName && !nextRoutine) {
    return (
      <Card style={[styles.card, { borderColor: `${theme.accent}55` }]}>
        <HeroBackground />
        <ThemedText type="smallBold">{t('home.noRoutinesTitle')}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('home.noRoutinesHint')}
        </ThemedText>
        <View style={styles.buttonRow}>
          <Button
            label={t('home.createRoutine')}
            icon={<Icon name={Icons.plus} size={16} color="textOnAccent" />}
            onPress={() => router.push('/planning/new')}
          />
        </View>
      </Card>
    );
  }

  const isInProgress = inProgressRoutineName !== null;

  return (
    <Card style={[styles.card, { borderColor: `${theme.accent}55` }]}>
      <HeroBackground />

      <ThemedText type="small" themeColor={isInProgress ? 'accent' : 'textSecondary'}>
        {isInProgress
          ? t('home.workoutInProgress')
          : nextSession?.isPlannedToday
            ? t('home.plannedToday')
            : t('home.nextSession')}
      </ThemedText>
      <ThemedText style={styles.title} numberOfLines={2}>
        {inProgressRoutineName ?? nextRoutine?.name}
      </ThemedText>
      {!isInProgress && nextRoutine && (
        <View style={styles.meta}>
          <Icon name={Icons.clock} size={16} color="textSecondary" />
          <ThemedText type="small" themeColor="textSecondary">
            {t('home.estimatedMinutes', { minutes: estimateRoutineMinutes(nextRoutine) })}
            {' • '}
            {t('planning.exerciseCount', { count: nextRoutine.exercises.length })}
          </ThemedText>
        </View>
      )}
      <View style={styles.buttonRow}>
        <Button
          label={isInProgress ? t('home.continueWorkout') : t('home.startWorkout')}
          icon={
            <Icon
              name={isInProgress ? Icons.play : Icons.arrowRight}
              size={16}
              color="textOnAccent"
            />
          }
          onPress={() =>
            // With a workout in progress, Train opens it; otherwise it starts this routine.
            isInProgress || !nextRoutine
              ? router.push('/train')
              : router.push({ pathname: '/train', params: { startRoutineId: nextRoutine.id } })
          }
        />
      </View>
    </Card>
  );
}

/** Decorative gym photo with a dark overlay so the text keeps its contrast. */
function HeroBackground() {
  const theme = useTheme();
  return (
    <View style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants">
      <Image
        source={homeHeroImage}
        contentFit="cover"
        accessible={false}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: `${theme.background}B3` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, overflow: 'hidden', paddingVertical: Spacing.four },
  title: { fontSize: 24, lineHeight: 30, fontWeight: 700, marginRight: 72 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  buttonRow: { flexDirection: 'row', marginTop: Spacing.two },
});
