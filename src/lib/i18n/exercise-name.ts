import type { TFunction } from 'i18next';

import { catalogEquipment } from '@/domain/catalog-equipment';
import type { Equipment, ExerciseName } from '@/domain/exercise';
import type { Id } from '@/domain/ids';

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

/** What a catalog exercise is done with; null for your own exercises. */
export function exerciseEquipment(exerciseId: Id): Equipment | null {
  return catalogEquipment[exerciseId] ?? null;
}

/** Translated equipment of an exercise ("Mancuernas"), or null. */
export function formatExerciseEquipment(exerciseId: Id, t: TFunction): string | null {
  const equipment = exerciseEquipment(exerciseId);
  return equipment ? t(`equipment.${equipment}`) : null;
}

/** True when another catalog exercise has the same name in the current language. */
function isSharedName(name: string, t: TFunction): boolean {
  let count = 0;
  for (const key of Object.keys(es.exercises)) {
    if (t(`exercises.${key}` as CatalogTranslationKey) === name && ++count > 1) {
      return true;
    }
  }
  return false;
}

/**
 * The name, plus its equipment when another exercise has the same name
 * ("Press de banca · Mancuernas"). For places with no room for a second line.
 */
export function formatExerciseLabel(exerciseId: Id, name: ExerciseName, t: TFunction): string {
  const text = formatExerciseName(name, t);
  const equipment = formatExerciseEquipment(exerciseId, t);
  return name.kind === 'catalog' && equipment && isSharedName(text, t)
    ? `${text} · ${equipment}`
    : text;
}
