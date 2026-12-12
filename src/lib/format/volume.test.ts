import { formatVolume } from './volume';

describe('formatVolume', () => {
  it('uses kilograms below one tonne', () => {
    expect(formatVolume(850, 'es')).toBe('850 kg');
  });

  it('uses tonnes with one decimal and the locale separator', () => {
    expect(formatVolume(12_400, 'es')).toBe('12,4 t');
    expect(formatVolume(12_400, 'en')).toBe('12.4 t');
  });
});
