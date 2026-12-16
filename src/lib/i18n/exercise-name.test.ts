import { catalogEquipment } from '@/domain/catalog-equipment';
import { migrations } from '@/lib/database/migrations';

import { en } from './locales/en';
import { es } from './locales/es';

/** Catalog exercise id → name key, from the seed rows. */
const seeded = [
  ...migrations.join('\n').matchAll(/\('(catalog-[\w-]+)', 'catalog', 'exercises\.(\w+)'/g),
].map(([, id, key]) => ({ id, key: key as keyof typeof es.exercises }));

describe('catalog exercise names', () => {
  it('every seeded exercise has equipment', () => {
    expect(seeded.filter(({ id }) => !(id in catalogEquipment))).toEqual([]);
    expect(seeded).toHaveLength(Object.keys(catalogEquipment).length);
  });

  it.each([
    ['es', es],
    ['en', en],
  ])('name and equipment tell every exercise apart in %s', (_, locale) => {
    const labels = seeded.map(
      ({ id, key }) => `${locale.exercises[key]} · ${locale.equipment[catalogEquipment[id]]}`,
    );
    const repeated = labels.filter((label, index) => labels.indexOf(label) !== index);
    expect(repeated).toEqual([]);
  });

  it.each([
    ['es', es, /mancuerna|con barra\b|en polea|en máquina|en multipower|con kettlebell/i],
    ['en', en, /dumbbell|barbell|\bcable\b|machine|smith|kettlebell/i],
  ])('no %s name repeats its equipment', (_, locale, equipmentWords) => {
    // Names of the movement itself, or of a special bar (EZ, hexagonal) the equipment doesn't say.
    const allowed = new Set(['cableCrossover', 'rowingMachine', 'ezBarCurl', 'trapBarDeadlift']);
    const offenders = seeded
      .filter(({ key }) => !allowed.has(key) && equipmentWords.test(locale.exercises[key]))
      .map(({ key }) => locale.exercises[key]);
    expect(offenders).toEqual([]);
  });
});
