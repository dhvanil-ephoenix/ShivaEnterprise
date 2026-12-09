'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { gujaratiPages, gujaratiPath } from '@/config/localized-pages';
import { siteConfig, type Locale } from '@/config/site.config';
import { translate, translateRaw, type TranslationParams } from '@/lib/i18n';

export type { TranslationParams } from '@/lib/i18n';

export interface LanguageContextType {
  locale: Locale;
  isGu: boolean;
  setLocale: (locale: Locale) => void;
  t: (path: string, params?: TranslationParams, fallback?: string) => string;
  tRaw: <T = unknown>(path: string, fallback?: T) => T;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children, initialLocale }: { children: React.ReactNode; initialLocale: Locale }) {
  const pathname = usePathname();
  const [preferred, setLocaleState] = useState<Locale>(initialLocale);
  const locale = pathname === '/gu' || pathname.startsWith('/gu/') ? 'gu' : preferred;

  // Load persisted language from localStorage or cookies
  useEffect(() => {
    try {
      const saved = localStorage.getItem('shiva_locale') as Locale | null;
      if (saved && siteConfig.supportedLocales.includes(saved)) {
        setLocaleState(saved);

      }
    } catch {
      // Ignore storage access errors in restricted iframe/browser contexts
    }
  }, []);

  // Update HTML document lang attribute whenever locale changes
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    try {
      localStorage.setItem('shiva_locale', newLocale);
      document.cookie = `shiva_locale=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Ignore storage errors
    }
    const base = pathname.replace(/^\/gu(?:\/|$)/, '/') || '/';
    if (Object.hasOwn(gujaratiPages, base)) {
      const path = newLocale === 'gu' ? gujaratiPath(base) : base;
      if (path !== pathname) window.location.assign(path + window.location.search + window.location.hash);
    }
  }, [pathname]);

  /**
   * Main translation function:
   * 1. Looks up `path` in active locale dictionary.
   * 2. If missing and active locale is not 'en', falls back to English dictionary.
   * 3. If still missing, falls back to `fallback` string if provided, or `path`.
   * 4. Interpolates any {param} variables.
   */
  const t = useCallback(
    (path: string, params?: TranslationParams, fallback?: string): string =>
      translate(locale, path, params, fallback),
    [locale]
  );

  /**
   * Retrieve raw objects, arrays, or primitive values from translation tree.
   */
  const tRaw = useCallback(
    <T = unknown>(path: string, fallback?: T): T => translateRaw(locale, path, fallback),
    [locale]
  );

  const isGu = useMemo(() => locale === 'gu', [locale]);

  const contextValue = useMemo<LanguageContextType>(
    () => ({
      locale,
      isGu,
      setLocale,
      t,
      tRaw,
    }),
    [locale, isGu, setLocale, t, tRaw]
  );

  return <LanguageContext.Provider value={contextValue}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      locale: 'en' as Locale,
      isGu: false,
      setLocale: () => { },
      t: (path: string, params?: TranslationParams, fallback?: string) =>
        translate('en', path, params, fallback),
      tRaw: <T = unknown>(path: string, fallback?: T) => translateRaw('en', path, fallback),
    };
  }
  return context;
}
