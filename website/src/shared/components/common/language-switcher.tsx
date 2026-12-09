'use client';

import { useState, useRef, useEffect } from 'react';
import { siteConfig } from '@/config/site.config';
import { usePathname } from 'next/navigation';
import { gujaratiPages, gujaratiPath } from '@/config/localized-pages';
import { useLanguage } from '@/context/language-context';
import { motion, AnimatePresence } from 'framer-motion';

export function LanguageSwitcher() {
  const pathname = usePathname();
  const base = pathname.replace(/^\/gu(?:\/|$)/, '/');
  const { locale, setLocale, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={dropdownRef} className="uiverse-lang-wrapper relative">
      {Object.hasOwn(gujaratiPages, base) && (
        <a className="sr-only focus:not-sr-only" hrefLang={pathname === base ? 'gu' : 'en'}
          lang={pathname === base ? 'gu' : 'en'} href={pathname === base ? gujaratiPath(base) : base}>
          {t(pathname === base ? 'languageSwitcher.label_gu' : 'languageSwitcher.label_en')}
        </a>
      )}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={t('languageSwitcher.select_language')}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        data-button-size="compact"
        className={`uiverse-lang-trigger inline-flex h-10 type-navigation-compact cursor-pointer items-center gap-2 rounded-full border px-3.5 font-semibold transition-all duration-200 ${isOpen
            ? 'is-active border-[var(--shiva-control-focus)] bg-[#f4e8c8] text-[#20231e] ring-4 ring-[#c49a42]/15'
            : 'border-[var(--shiva-control-border)]/35 bg-white/75 text-[var(--shiva-control-text)] hover:border-[var(--shiva-control-focus)] hover:bg-white'
          }`}
      >
        <span className="uiverse-trigger-icon flex items-center text-[#967129]">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
        </span>
        <span className="uiverse-trigger-label">
          {t('languageSwitcher.label_' + locale)}
        </span>
        <span
          className={`uiverse-trigger-chevron flex items-center text-[#7a715f] transition-transform duration-200 ${isOpen ? 'open rotate-180 text-[#967129]' : ''
            }`}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </button>

      {/* Theme-matched language selector with the existing Framer Motion transition. */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="uiverse-lang-card absolute top-[calc(100%+8px)] right-0 z-[1100] w-[260px] rounded-2xl border border-[#e5deca] bg-[#faf9f5] p-2.5 text-[#20231e] shadow-[0_20px_50px_-18px_rgba(32,35,30,0.32)]"
            role="dialog"
            aria-label={t('languageSwitcher.dialog_label')}
          >
            <span className="block px-2.5 pt-1.5 pb-2 text-xs font-bold uppercase tracking-wider text-[var(--shiva-label-muted)]">
              {t('languageSwitcher.select_language')}
            </span>

            <div className="flex flex-col gap-1">
              {siteConfig.supportedLocales.map(language => (
              <button
                key={language}
                lang={language}
                aria-pressed={locale === language}
                type="button"
                className={`uiverse-lang-opt-btn flex w-full cursor-pointer items-center gap-3 rounded-xl border px-2.5 py-2 text-left transition-colors duration-150 ${locale === language
                    ? 'is-active border-[#c49a42]/50 bg-[#eee5cb] font-bold text-[#20231e]'
                    : 'border-transparent bg-transparent text-[#514b3f] hover:bg-[#f1eddf] hover:text-[#20231e]'
                  }`}
                onClick={() => {
                  setLocale(language);
                  setIsOpen(false);
                }}
                aria-label={t('languageSwitcher.select_' + language)}
              >
                <div
                  className={`opt-icon-frame opt-icon-en grid size-9 shrink-0 place-items-center rounded-xl ${locale === language ? 'bg-[#e8d8ac] text-[#80601f]' : 'bg-[#f0ede4] text-[var(--shiva-label-muted)]'
                    }`}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-semibold text-[#20231e]">{t('languageSwitcher.label_' + language)}</span>
                </div>
                {locale === language && (
                  <div className="grid size-5 shrink-0 place-items-center rounded-full bg-[#c49a42] text-[#20231e] shadow-xs">
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                )}
              </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
