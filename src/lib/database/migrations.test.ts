import { es } from '@/lib/i18n/locales/es';

import { migrations } from './migrations';

describe('exercise catalog seeds', () => {
  const seededKeys = [...migrations.join('\n').matchAll(/'exercises\.(\w+)'/g)].map(
    ([, key]) => key,
  );
  const seededIds = [...migrations.join('\n').matchAll(/\('(catalog-[\w-]+)', 'catalog'/g)].map(
    ([, id]) => id,
  );

  it('seeds the full catalog', () => {
    expect(seededKeys.length).toBeGreaterThan(150);
  });

  it('has a translated name for every seeded exercise', () => {
    const missing = seededKeys.filter((key) => !(key in es.exercises));

    expect(missing).toEqual([]);
  });

  it('never seeds the same exercise twice', () => {
    expect(new Set(seededIds).size).toBe(seededIds.length);
    expect(new Set(seededKeys).size).toBe(seededKeys.length);
  });
});
