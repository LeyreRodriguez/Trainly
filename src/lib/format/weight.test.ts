import { formatVolume } from './volume';
import {
  formatWeight,
  formatWeightInput,
  fromDisplayWeight,
  kgPerLb,
  toDisplayWeight,
} from './weight';

describe('weight units', () => {
  it('leaves kg as it is', () => {
    expect(toDisplayWeight(62.5, 'kg')).toBe(62.5);
    expect(fromDisplayWeight(62.5, 'kg')).toBe(62.5);
  });

  it('converts pounds with the exact factor', () => {
    expect(kgPerLb).toBe(0.45359237);
    expect(toDisplayWeight(kgPerLb * 100, 'lb')).toBeCloseTo(100);
    expect(fromDisplayWeight(100, 'lb')).toBe(45.359);
  });

  it.each([135, 45, 2.5, 225, 315, 0])('round-trips %p lb through storage', (pounds) => {
    expect(formatWeightInput(fromDisplayWeight(pounds, 'lb'), 'lb')).toBe(String(pounds));
  });

  it('keeps NaN so validation can reject it', () => {
    expect(fromDisplayWeight(Number.NaN, 'lb')).toBeNaN();
  });

  it('formats with the unit and the locale separator', () => {
    expect(formatWeight(62.5, 'es')).toBe('62,5 kg');
    expect(formatWeight(62.5, 'es', 'lb')).toBe('137,8 lb');
    expect(formatWeight(100, 'en', 'lb')).toBe('220.5 lb');
    expect(formatWeightInput(62.5, 'kg')).toBe('62.5');
  });
});

describe('formatVolume in pounds', () => {
  it('uses lb, then thousands of lb', () => {
    expect(formatVolume(850, 'en', 'lb')).toBe('1,874 lb');
    expect(formatVolume(12_400, 'es', 'lb')).toBe('27,3k lb');
  });
});
