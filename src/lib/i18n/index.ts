import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { en } from './locales/en';
import { es } from './locales/es';

export const supportedLanguages = ['es', 'en'] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];

const fallbackLanguage: SupportedLanguage = 'en';

function isSupportedLanguage(code: string | null | undefined): code is SupportedLanguage {
  return supportedLanguages.some((language) => language === code);
}

export function getDeviceLanguage(): SupportedLanguage {
  const deviceLanguage = getLocales()[0]?.languageCode;
  return isSupportedLanguage(deviceLanguage) ? deviceLanguage : fallbackLanguage;
}

void i18n.use(initReactI18next).init({
  resources: {
    es: { translation: es },
    en: { translation: en },
  },
  lng: getDeviceLanguage(),
  fallbackLng: fallbackLanguage,
  interpolation: { escapeValue: false },
});

/** Uses the language chosen in Ajustes, or the phone's for "system". */
export function applyLanguagePreference(preference: 'system' | SupportedLanguage): void {
  const language = preference === 'system' ? getDeviceLanguage() : preference;
  if (i18n.language !== language) {
    void i18n.changeLanguage(language);
  }
}

export default i18n;
