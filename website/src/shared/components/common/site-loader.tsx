'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/context/language-context';
import { siteConfig } from '@/config/site.config';

const PROGRESS_MS = 180;

export function SiteLoader() {
  const { t } = useLanguage();
  const [shouldRender, setShouldRender] = useState(true);

  useEffect(() => {
    // The loader can finish before hydration on a slow connection.
    const remove = () => setShouldRender(false);
    if (performance.getEntriesByName('shiva:loader-finished', 'mark').length) remove();
    else window.addEventListener('shiva:loader-finished', remove, { once: true });
    return () => window.removeEventListener('shiva:loader-finished', remove);
  }, []);

  if (!shouldRender) return null;
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[999999] select-none overflow-hidden"
      role="status"
      data-site-loader
      aria-live="polite"
      aria-label={t('common.loading_company', { company: siteConfig.name })}
    >
      <style>{`
        @property --sl-progress { syntax: '<integer>'; inherits: true; initial-value: 1; }
        [data-site-loader] { --sl-progress: 1; transition: --sl-progress ${PROGRESS_MS}ms ease-out; }
        .sl-counter::before { counter-reset: loader-percent var(--sl-progress); content: counter(loader-percent); }
        .sl-bar { width: calc(var(--sl-progress) * 1%); }
        @keyframes sl-logo-in {
          from { opacity: 0; transform: translateY(16px) scale(0.95); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes sl-dot {
          0%, 100% { transform: scale(1); opacity: 1; }
          50%      { transform: scale(0.45); opacity: 0.5; }
        }
        .sl-dot { animation: sl-dot 1.1s ease-in-out infinite; }
        .sl-logo { animation: sl-logo-in 0.8s cubic-bezier(0.16, 1, 0.3, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          [data-site-loader] { transition: none; }
          .sl-anim { animation: none !important; }
        }
      `}</style>

      <noscript><style>{'[data-site-loader] { display: none !important; }'}</style></noscript>
      <div className="absolute inset-0 flex flex-col bg-[var(--shiva-paper)] text-black">
        {/* top-left brand */}
        <div className="flex items-center gap-2 px-5 pt-6 text-xs font-semibold sm:px-10 sm:pt-8 sm:text-sm">
          <span
            className="sl-anim sl-dot size-2 rounded-full bg-black"
          />
          {siteConfig.name}
        </div>

        {/* centre logo */}
        <div className="flex flex-1 items-center justify-center px-5">
          <div
            className="sl-anim sl-logo relative h-[96px] w-[230px] sm:h-[130px] sm:w-[310px] lg:h-[150px] lg:w-[360px]"
          >
            <img
              src="/logo/shiva-loader-360.webp"
              srcSet="/logo/shiva-loader-360.webp 360w, /logo/shiva-loader-480.webp 480w, /logo/shiva-loader-720.webp 720w, /logo/shiva-loader-1080.webp 1080w"
              sizes="(min-width: 1024px) 360px, (min-width: 640px) 310px, 230px"
              alt={siteConfig.name}
              width={360}
              height={152}
              fetchPriority="high"
              className="block h-full w-full object-contain"
            />
          </div>
        </div>

        {/* bottom: big counter + progress line */}
        <div className="px-5 pb-6 sm:px-10 sm:pb-8">
          <div className="mb-4 flex items-end justify-between">
            <div className="flex items-start font-extrabold leading-[0.85] tracking-tighter tabular-nums">
              <span aria-hidden="true" className="sl-counter text-[clamp(4.5rem,16vw,11rem)]" />
              <span className="mt-2 text-[clamp(1.25rem,3.5vw,2.5rem)]">%</span>
            </div>
            <span className="pb-1 text-xs font-semibold sm:text-sm">{t('common.loading')}</span>
          </div>

          <div className="h-[6px] w-full overflow-hidden rounded-full bg-black/15">
            <div
              className="sl-bar h-full rounded-full bg-black"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default SiteLoader;
