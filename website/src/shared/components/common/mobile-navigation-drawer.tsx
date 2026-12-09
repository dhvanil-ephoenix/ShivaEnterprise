'use client';

import type { MouseEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import { IconArrowUpRight, IconBook, IconCheck, IconChevronDown, IconChevronRight, IconHome, IconInfoCircle, IconLayoutGrid, IconMail, IconPhoneCall, IconTags, IconX } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { siteConfig } from '@/config/site.config';
import { categoryPath } from '@/lib/catalog-navigation';
import { SearchBar } from './search-bar';
import { SafeImage } from './no-image-placeholder';
import { getTransparentProductImageUrl } from '@/shared/utils/product-image';

interface NavigationLink {
  href: string;
  label: string;
  active: boolean;
  hasDropdown?: boolean;
}

interface CategoryLink {
  id: string;
  slug: string;
  name: string;
  parentId?: string | null;
  imageUrl?: string | null;
  productCount: number;
}

interface MobileNavigationDrawerProps {
  open: boolean;
  onClose: () => void;
  productsOpen: boolean;
  onProductsToggle: () => void;
  links: readonly NavigationLink[];
  categories: readonly CategoryLink[];
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}

const drawerList: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.12 } },
};
const drawerItem: Variants = {
  hidden: { opacity: 0, x: 16 },
  show: { opacity: 1, x: 0, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } },
};

export function MobileNavigationDrawer({
  open,
  onClose,
  productsOpen,
  onProductsToggle,
  links,
  categories,
  onNavigate,
}: MobileNavigationDrawerProps) {
  const { locale, setLocale, t } = useLanguage();
  const selectedCategory = useSearchParams().get('category');
  const rootCategories = categories.filter((category) => !category.parentId);
  const number = new Intl.NumberFormat(locale === 'en' ? 'en-IN' : locale);
  const modelLabel = (count: number) => t(
    count === 1 ? 'nav.megaMenu.model_count_one' : 'nav.megaMenu.model_count',
    { count: number.format(count) },
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-auto fixed inset-0 z-[1000] flex justify-end bg-black/50"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            id="mobile-navigation-drawer"
            className="box-border flex h-dvh w-[min(88vw,380px)] flex-col overflow-hidden bg-white text-black shadow-[-24px_0_50px_-24px_rgba(0,0,0,0.45)]"
            aria-label={t('navbar.mobile_navigation')}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="h-1 w-full flex-none bg-[var(--shiva-paper)]" />

            <div className="flex flex-none items-center justify-between px-5 py-4">
              <Link href="/" onClick={onClose} aria-label={t('common.home_link', { company: siteConfig.name })}>
                <Image
                  src="/logo/shiva-enterprise-logo.png"
                  alt={siteConfig.name}
                  width={150}
                  height={42}
                  className="block h-[34px] w-auto object-contain"
                />
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="grid size-10 cursor-pointer place-items-center rounded-full border border-black/15 bg-white text-black transition-colors hover:bg-[var(--shiva-paper)]"
                aria-label={t('navbar.close_menu')}
              >
                <IconX size={20} />
              </button>
            </div>

            <div className="flex flex-none flex-col gap-3 px-5 pb-3">
              <SearchBar variant="mobile" onSearchComplete={onClose} />
              <div role="group" aria-label={t('languageSwitcher.select_language')} className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--shiva-line)] bg-[var(--shiva-ivory)] p-1">
                {siteConfig.supportedLocales.map(language => (
                  <button key={language} type="button" lang={language} aria-pressed={locale === language}
                    onClick={() => setLocale(language)}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-[#554f45] aria-pressed:bg-white aria-pressed:text-black aria-pressed:shadow-sm">
                    {t('languageSwitcher.label_' + language)}
                    {locale === language && <IconCheck size={16} aria-hidden="true" className="text-[var(--shiva-gold-deep)]" />}
                  </button>
                ))}
              </div>
            </div>

            <motion.nav
              variants={drawerList}
              initial="hidden"
              animate="show"
              data-lenis-prevent
              className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain border-t border-black/10 px-5 [scrollbar-color:#d4d4d4_transparent] [scrollbar-width:thin]"
              aria-label={t('navbar.mobile_navigation')}
            >
              {links.map((item) => {
                if (item.hasDropdown) {
                  return (
                    <motion.div variants={drawerItem} key={item.href} className="border-b border-black/10">
                      <button
                        type="button"
                        className={`group flex min-h-14 w-full cursor-pointer items-center gap-3.5 border-0 bg-transparent p-0 text-left type-navigation font-semibold transition-colors ${item.active || productsOpen ? 'text-black' : 'text-slate-700 hover:text-black'}`}
                        aria-expanded={productsOpen}
                        aria-controls="mobile-product-categories"
                        onClick={onProductsToggle}
                      >
                        <span className={`grid size-9 place-items-center rounded-full transition-colors ${item.active || productsOpen ? 'bg-[var(--shiva-paper)] text-black' : 'bg-[var(--shiva-paper)]/25 text-black group-hover:bg-[var(--shiva-paper)]/50'}`}>
                          <IconLayoutGrid size={19} />
                        </span>
                        <span className="flex-1">{item.label}</span>
                        <IconChevronDown size={17} className={`mr-1 text-slate-400 transition-transform duration-200 ${productsOpen ? 'rotate-180 text-black' : ''}`} />
                      </button>
                      <div id="mobile-product-categories" hidden={!productsOpen} className="mb-4 ml-[3.125rem] border-l border-[#d9c28e]/50 pl-3">
                        <div className="mb-2 flex items-center justify-between gap-3 px-2">
                          <span className="type-eyebrow text-[10px] uppercase tracking-[0.12em] text-[#74694f]">
                            {t('nav.megaMenu.browse_categories')}
                          </span>
                          <span className="grid size-6 shrink-0 place-items-center rounded-full border border-[#e5d5ad] bg-[#fffdf8] text-[10px] text-[#74694f]">
                            {number.format(rootCategories.length)}
                          </span>
                        </div>
                        <div className="flex flex-col gap-1">
                          {rootCategories.map((category) => (
                            <Link
                              key={category.id}
                              href={categoryPath(category.slug)}
                              onClick={onClose}
                              className={`group flex min-h-[58px] items-center gap-2.5 rounded-xl border px-2 py-1.5 no-underline transition-colors ${selectedCategory === category.slug || selectedCategory === category.id ? 'border-[#e5d5ad] bg-[#fffdf8] text-[#171b15] shadow-[0_5px_14px_-10px_rgba(27,41,60,0.45)]' : 'border-transparent text-slate-600 hover:border-[#eee2c7] hover:bg-white/70 hover:text-black'}`}
                            >
                              <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#f5f1e8]">
                                <SafeImage
                                  src={getTransparentProductImageUrl(category.imageUrl, { forceBackgroundRemoval: true, width: 112 })}
                                  alt=""
                                  width={40}
                                  height={32}
                                  className="h-full w-full object-contain"
                                  fallbackVariant="thumbnail"
                                />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[12.5px] font-semibold leading-snug">{category.name}</span>
                                <span className="mt-0.5 block text-[10.5px] leading-tight text-[#827965]">
                                  {modelLabel(category.productCount)}
                                </span>
                              </span>
                              <IconChevronRight size={15} className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-black" />
                            </Link>
                          ))}
                        </div>
                        <Link href="/products" onClick={onClose} className="group flex min-h-10 items-center gap-2.5 py-2 text-[13px] font-semibold text-[#8b6823] no-underline transition-colors hover:text-black">
                          <span className="min-w-0 flex-1">{t('navbar.all_categories')}</span>
                          <IconArrowUpRight size={15} className="shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </Link>
                      </div>
                    </motion.div>
                  );
                }

                const MobileIcon = item.href === '/'
                  ? IconHome
                  : item.href === '/about'
                    ? IconInfoCircle
                  : item.href === '/brands'
                    ? IconTags
                    : item.href === '/blogs'
                      ? IconBook
                      : IconMail;

                return (
                  <motion.div variants={drawerItem} key={item.href} className="border-b border-black/10">
                    <Link
                      href={item.href}
                      className={`group flex min-h-14 type-navigation shrink-0 items-center gap-3.5 font-semibold no-underline transition-colors ${item.active ? 'text-black' : 'text-slate-700 hover:text-black'}`}
                      data-managed-scroll={item.href.startsWith('/contact') ? '' : undefined}
                      onClick={(event) => {
                        onClose();
                        onNavigate(event, item.href);
                      }}
                    >
                      <span className={`grid size-9 place-items-center rounded-full transition-colors ${item.active ? 'bg-[var(--shiva-paper)] text-black' : 'bg-[var(--shiva-paper)]/25 text-black group-hover:bg-[var(--shiva-paper)]/50'}`}>
                        <MobileIcon size={19} />
                      </span>
                      <span className="flex-1">{item.label}</span>
                      <IconChevronRight size={16} className="text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-black" />
                    </Link>
                  </motion.div>
                );
              })}
            </motion.nav>

            <div className="flex flex-none flex-col gap-2 border-t border-[var(--shiva-line)] bg-[var(--shiva-ivory)] px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <a className="flex min-h-11 items-center gap-3 rounded-lg text-[#252522] no-underline" href={`tel:${siteConfig.contact.primaryPhoneRaw}`}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-[var(--shiva-gold-border)] bg-white text-[var(--shiva-gold-deep)]"><IconPhoneCall size={19} /></span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <strong className="text-[13px] font-bold">{t('navbar.need_help')}</strong>
                  <span className="text-xs leading-relaxed text-[#595349]">{t('navbar.team_assist')}</span>
                </span>
              </a>
              <Link
                href="/contact#contact-form"
                data-managed-scroll
                onClick={(event) => {
                  onClose();
                  onNavigate(event, '/contact#contact-form');
                }}
                className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl bg-[var(--shiva-gold)] py-2 pr-2 pl-4 text-sm font-bold text-black no-underline focus-visible:outline-black"
              >
                <span>{t('navbar.request_a_quote')}</span>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#252522] text-white"><IconArrowUpRight size={18} /></span>
              </Link>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
