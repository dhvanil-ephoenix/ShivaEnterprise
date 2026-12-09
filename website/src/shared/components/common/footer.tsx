'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useLenis } from 'lenis/react';
import { useLanguage } from '@/context/language-context';
import {
  IconArrowUp,
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandWhatsapp,
  IconBrandX,
} from '@tabler/icons-react';
import { siteConfig } from '@/config/site.config';
import { FOOTER_COLUMNS } from '@/constants/navigation';
import { gujaratiPages, gujaratiPath } from '@/config/localized-pages';

function DeveloperCredit({ origin }: { origin: string }) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const [sourcePage, setSourcePage] = useState('');
  // Use the browser-facing path after hydration, including on rewritten routes.
  useEffect(() => { setSourcePage(window.location.pathname); }, [pathname]);

  const destination = new URL('https://www.ephoenixsolutions.com/');
  destination.search = new URLSearchParams({
    utm_source: new URL(origin).hostname,
    utm_medium: 'referral',
    utm_campaign: 'developer_credit',
    utm_content: 'footer',
    ...(sourcePage && { source_page: sourcePage }),
  }).toString();

  return (
    <p className="m-0 border-l-2 border-neutral-600 pl-4 text-xs font-medium text-neutral-400">
      {t('footer.developer_credit')}{' '}
      <a className="font-bold text-white hover:underline" href={destination.href} target="_blank" rel="noopener noreferrer">
        ePhoenix
      </a>
    </p>
  );
}

export function Footer({ origin }: { origin: string }) {
  const { t, locale } = useLanguage();
  function footerHref(href: string) {
    const [path, hash] = href.split('#');
    return locale === 'gu' && Object.hasOwn(gujaratiPages, path)
      ? gujaratiPath(path) + (hash ? '#' + hash : '') : href;
  }
  const lenis = useLenis();

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (lenis) lenis.scrollTo(0, { duration: 0.8, immediate: reduceMotion, force: true });
    else window.scrollTo({ top: 0, behavior: reduceMotion ? 'instant' : 'smooth' });
  };

  const socials = [
    { label: 'Facebook', href: siteConfig.social.facebook, Icon: IconBrandFacebook },
    { label: 'X', href: siteConfig.social.twitter, Icon: IconBrandX },
    { label: 'Instagram', href: siteConfig.social.instagram, Icon: IconBrandInstagram },
    { label: 'WhatsApp', href: siteConfig.contact.whatsappLink, Icon: IconBrandWhatsapp },
  ];

  return (
    <footer className="w-full bg-[#0f0f11] text-[#a1a1aa]">
      <div className="site-container section-space-normal">
        {/* 4 Clean Typographic Columns - Simple, Minimalist, Exact Deep Links */}
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-4 lg:gap-12">
          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.titleKey} aria-label={t(col.titleKey)}>
              <h3 className="text-sm font-semibold tracking-tight text-white sm:text-[15px]">
                {t(col.titleKey)}
              </h3>
              <ul className="mt-4 space-y-3 p-0 text-sm list-none m-0">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={footerHref(link.href)}
                      className="text-[#8e8e93] transition-colors duration-200 hover:text-white"
                    >
                      {t(link.labelKey)}
                    </Link>
                  </li>
                ))}
                {col.viewAll && (
                  <li>
                    <Link
                      href={col.viewAll.href}
                      className="text-[var(--shiva-gold)] font-medium transition-colors duration-200 hover:underline"
                    >
                      {t(col.viewAll.labelKey)}
                    </Link>
                  </li>
                )}
              </ul>
            </nav>
          ))}

          {/* Column 4: Contact & Headquarters */}
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-white sm:text-[15px]">
              {t('footer.contact_headquarters')}
            </h3>
            <ul className="mt-4 space-y-3 p-0 text-sm list-none m-0">
              <li>
                <a
                  href={`tel:${siteConfig.contact.primaryPhoneRaw}`}
                  className="text-[#8e8e93] transition-colors duration-200 hover:text-white block font-medium"
                >
                  {siteConfig.contact.primaryPhone}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="text-[#8e8e93] transition-colors duration-200 hover:text-white block wrap-anywhere"
                >
                  {siteConfig.contact.email}
                </a>
              </li>
              <li className="text-xs text-neutral-500">
                {t('footer.working_hours', {
                  opens: siteConfig.officeHours.opensDisplay,
                  closes: siteConfig.officeHours.closesDisplay,
                })}
              </li>
              <li className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
                <Link
                  href={footerHref('/contact#offices')}
                  className="sm:whitespace-nowrap text-xs font-medium text-neutral-300 transition-colors hover:text-white hover:underline"
                >
                  {t('footer.view_offices_map')}
                </Link>
                <a
                  href={siteConfig.contact.whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--shiva-gold)] hover:underline"
                >
                  <span>{t('footer.chat_whatsapp_direct')}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Thin Subtle Divider Line (Just like the reference image) */}
        <div className="mt-12 mb-8 border-t border-neutral-800/80 sm:mt-16 sm:mb-10" />

        {/* Bottom Bar: Brand Emblem, Copyright & Circular Elements */}
        <div className="flex flex-col items-center justify-between gap-4 text-xs text-neutral-500 sm:flex-row">
          {/* Left: Maintained by / Brand with circular emblem */}
          <div className="flex items-center gap-2.5">
            <Link href={footerHref('/')} className="inline-flex items-center gap-2.5">
              <span className="grid size-5 place-items-center rounded-full bg-[var(--shiva-gold)] text-[10px] font-extrabold text-[#0f0f11]">
                {siteConfig.name.charAt(0)}
              </span>
              <span className="text-neutral-400">
                {t('footer.company_name')}
              </span>
            </Link>
            <span className="text-neutral-600">·</span>
            <span>© {new Date().getFullYear()} {t('footer.all_rights_reserved')}</span>
          </div>

          {/* Right: Social circle icons & Back to Top circle pill */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              {socials.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="grid size-7 place-items-center rounded-full bg-[#18181b] text-neutral-400 no-underline transition-all duration-200 hover:bg-[var(--shiva-gold)] hover:text-[#0f0f11] hover:scale-105"
                >
                  <Icon size={14} stroke={1.8} aria-hidden="true" />
                </a>
              ))}
            </div>

            <button
              type="button"
              onClick={scrollToTop}
              aria-label={t('footer.back_to_top')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-800 bg-[#18181b] px-3 py-1 text-[11px] font-medium text-neutral-400 transition-all hover:border-neutral-600 hover:text-white"
            >
              <span>{t('footer.top')}</span>
              <IconArrowUp size={12} stroke={2.5} />
            </button>
          </div>
        </div>

        <div className="mt-6 border-t border-neutral-800/80 pt-4">
          <DeveloperCredit origin={origin} />
        </div>
      </div>
    </footer>
  );
}

export default Footer;
