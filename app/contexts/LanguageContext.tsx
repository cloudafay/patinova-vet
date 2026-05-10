'use client';

import React, { createContext, useContext } from 'react';

interface LanguageContextType {
  currentLanguage: string;
  setLanguage: (lang: string) => void;
  availableLanguages: { code: string; name: string; flag: string }[];
  isClient: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const availableLanguages = [
  { code: 'tr', name: 'Türkçe', flag: '🇹🇷' }
];

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const setLanguage = (_lang: string) => {
    // Tek dil desteği: Türkçe — dil değiştirme devre dışı
  };

  return (
    <LanguageContext.Provider value={{ currentLanguage: 'tr', setLanguage, availableLanguages, isClient: true }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
