'use client';

import { useLanguage } from '../contexts/LanguageContext';
import { useState, useEffect } from 'react';

// Static imports for translations
import enTranslations from '../../messages/en.json';
import trTranslations from '../../messages/tr.json';
import esTranslations from '../../messages/es.json';
import frTranslations from '../../messages/fr.json';
import { translateTurkishUiText } from '../lib/turkish-localization';

interface Translations {
  [key: string]: any;
}

const translationMap: Record<string, Translations> = {
  en: enTranslations,
  tr: trTranslations,
  es: esTranslations,
  fr: frTranslations,
};

export function useTranslations() {
  const { currentLanguage } = useLanguage();
  const [translations, setTranslations] = useState<Translations>(translationMap.tr);
  const [isClient, setIsClient] = useState(true);
  const [translationsLoaded, setTranslationsLoaded] = useState(true);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isClient) {
      const selectedTranslations = translationMap[currentLanguage] || translationMap.en;
      setTranslations(selectedTranslations);
      setTranslationsLoaded(true);
    }
  }, [currentLanguage, isClient]);

  const t = (key: string, params?: Record<string, string | number>): string => {
    const keys = key.split('.');
    let value: any = translations;

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        console.warn(`Translation key not found: ${key} at step: ${k}`);
        return key; // Return key if translation not found
      }
    }

    if (typeof value !== 'string') {
      console.warn(`Translation value is not a string for key: ${key}, value:`, value);
      return key;
    }

    // Replace parameters in the translation string
    const translatedValue = params
      ? value.replace(/\{(\w+)\}/g, (match, paramKey) => {
        return params[paramKey]?.toString() || match;
      })
      : value;

    return currentLanguage === 'tr' ? translateTurkishUiText(translatedValue) : translatedValue;
  };

  return { t, currentLanguage, isClient, translationsLoaded };
}
