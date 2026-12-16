/**
 * @jest-environment node
 */
import { catalogEquipment } from '@/domain/catalog-equipment';

declare const __dirname: string;

const fs = require('node:fs') as {
  readFileSync: (path: string, encoding: 'utf8') => string;
  existsSync: (path: string) => boolean;
};

// Read as text: in Jest the image requires don't resolve to real files.
const registry = fs.readFileSync(`${__dirname}/exercise-art.ts`, 'utf8');
const entries = [...registry.matchAll(/^  '([\w-]+)': \[\n([\s\S]*?)\n  \],/gm)].map(
  ([, id, body]) => ({
    id,
    files: [...body.matchAll(/require\('\.\.\/\.\.\/\.\.\/(assets\/[^']+)'\)/g)].map(
      ([, path]) => path,
    ),
  }),
);

describe('bundled exercise art', () => {
  it('covers every catalog exercise, and nothing else', () => {
    expect(entries.map(({ id }) => id).sort()).toEqual(Object.keys(catalogEquipment).sort());
  });

  it('gives each exercise one to three frames of its own, in order', () => {
    for (const { id, files } of entries) {
      expect(files.length).toBeGreaterThanOrEqual(1);
      expect(files.length).toBeLessThanOrEqual(3);
      expect(files).toEqual(files.map((_, index) => `assets/exercise-art/${id}-${index + 1}.png`));
    }
  });

  it('points to files that exist', () => {
    const missing = entries
      .flatMap(({ files }) => files)
      .filter((path) => !fs.existsSync(`${__dirname}/../../../${path}`));
    expect(missing).toEqual([]);
  });
});
