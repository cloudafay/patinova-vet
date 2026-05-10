'use client';

import { useLanguage } from '../contexts/LanguageContext';
import trTranslations from '../../messages/tr.json';
import { translateTurkishUiText } from '../lib/turkish-localization';

interface Translations {
  [key: string]: any;
}

export function useTranslations() {
  const { currentLanguage } = useLanguage();
  const translations: Translations = trTranslations;

  const t = (key: string, params?: Record<string, string | number>): string => {
    const keys = key.split('.');
    let value: any = translations;

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        console.warn(`Translation key not found: ${key} at step: ${k}`);
        return key;
      }
    }

    if (typeof value !== 'string') {
      console.warn(`Translation value is not a string for key: ${key}, value:`, value);
      return key;
    }

    // Replace parameters in the translation string
    const translatedValue = params
      ? value.replace(/\{(\w+)\}/g, (match: string, paramKey: string) => {
        return params[paramKey]?.toString() || match;
      })
      : value;

    return translateTurkishUiText(translatedValue);
  };

  return { t, currentLanguage, isClient: true, translationsLoaded: true };
}
