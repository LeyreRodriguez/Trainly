import type { TFunction } from 'i18next';

import type { ExerciseName } from '@/domain/exercise';

import { es, type Translations } from './locales/es';

type CatalogTranslationKey = `exercises.${keyof Translations['exercises']}`;

const catalogPrefix = 'exercises.';

function isCatalogTranslationKey(key: string): key is CatalogTranslationKey {
  return key.startsWith(catalogPrefix) && key.slice(catalogPrefix.length) in es.exercises;
}

export function formatExerciseName(name: ExerciseName, t: TFunction): string {
  if (name.kind === 'custom') {
    return name.value;
  }
  return isCatalogTranslationKey(name.translationKey)
    ? t(name.translationKey)
    : name.translationKey;
}
