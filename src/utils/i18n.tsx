/* oxlint-disable react/only-export-components */
import React, { createContext, useContext, useMemo } from 'react';

export type Locale = 'ja' | 'en';

export const DEFAULT_LOCALE: Locale = 'ja';
export const SUPPORTED_LOCALES = ['ja', 'en'] as const;

export interface LocalizedValue<T> {
  readonly ja: T;
  readonly en: T;
}

export type LocalizedText = LocalizedValue<string>;

export function getAlternateLocale(locale: Locale): Locale {
  return locale === 'en' ? 'ja' : 'en';
}

export function pickLocale<T>(locale: Locale, value: LocalizedValue<T>): T {
  return locale === 'en' ? value.en : value.ja;
}

export const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export interface LocaleProviderProps {
  locale: Locale;
  children: React.ReactNode;
}

export const LocaleProvider: React.FC<LocaleProviderProps> = ({ locale, children }) => (
  <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
);

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

export type TranslateFn = <T = string>(ja: T, en: T) => T;

export interface I18nHelpers {
  locale: Locale;
  isEn: boolean;
  t: TranslateFn;
  pick: <T>(value: LocalizedValue<T>) => T;
}

export function useI18n(): I18nHelpers {
  const locale = useLocale();
  return useMemo(
    () => ({
      locale,
      isEn: locale === 'en',
      t: <T = string>(ja: T, en: T): T => (locale === 'en' ? en : ja),
      pick: <T,>(value: LocalizedValue<T>): T => pickLocale(locale, value),
    }),
    [locale]
  );
}
