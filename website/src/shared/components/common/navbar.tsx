'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useLenis } from 'lenis/react';
import { useLanguage } from '@/context/language-context';
import { NavMegaMenu } from '@/shared/components/common/nav-mega-menu';
import { LanguageSwitcher } from '@/shared/components/common/language-switcher';
import { MAIN_NAV_LINKS } from '@/constants/navigation';
import { siteConfig } from '@/config/site.config';
import { useCatalog } from '@/context/catalog-context';
import { motion, AnimatePresence, useMotionValue, useSpring, useReducedMotion, type MotionStyle } from 'framer-motion';
import { MobileNavigationDrawer } from './mobile-navigation-drawer';
import styles from './navbar.module.css';
import gsap from 'gsap';
import {
  IconChevronDown,
  IconMenu2,
  IconX,
  IconArrowUpRight,
} from '@tabler/icons-react';

/* Header palette: translucent ivory, warm gold and charcoal. */

/* Same design as the Hero "Explore Products" button */
const QUOTE_BTN_BASE =
  'group inline-flex h-12 cursor-pointer items-center justify-center gap-3 rounded-full pl-6 pr-2 text-sm font-semibold no-underline transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2';

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const isProductDetail = /^\/products\/[^/]+\/?$/.test(pathname);
  const lenis = useLenis();
  const handleNavClick = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!['/contact', '/contact#contact-form'].includes(href) || pathname !== '/contact' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.replaceState(window.history.state, '', href);
    const form = href.includes('#') ? document.getElementById('contact-form') : null;
    const offset = (document.querySelector('.site-header-navbar')?.getBoundingClientRect().height ?? 80) + 24;
    const top = form ? window.scrollY + form.getBoundingClientRect().top - offset : 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (lenis) lenis.scrollTo(top, { immediate: reduce, force: true });
    else window.scrollTo({ top, behavior: reduce ? 'instant' : 'smooth' });
  };
  const { t } = useLanguage();
  const catalog = useCatalog();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileProductsOpen, setMobileProductsOpen] = useState(false);
  const [productsDropdownOpen, setProductsDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const isHeroOverlay = isHome;
  const reduceMotion = useReducedMotion();
  const scrollProgress = useMotionValue(0);
  const easedProgress = useSpring(scrollProgress, { stiffness: 220, damping: 32, mass: 0.7 });
  const headerProgress = reduceMotion ? scrollProgress : easedProgress;
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  // Logo entrance (GSAP)
  useEffect(() => {
    if (logoRef.current) {
      gsap.fromTo(
        logoRef.current,
        { opacity: 0, y: -10 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }
      );
    }
  }, []);

  const handleDropdownEnter = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setProductsDropdownOpen(true);
  };

  const handleDropdownLeave = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(() => setProductsDropdownOpen(false), 180);
  };

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProductsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setMobileProductsOpen(false);
    setProductsDropdownOpen(false);
  }, [pathname]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1360px)');
    const closeDrawer = () => {
      if (desktop.matches) setMobileMenuOpen(false);
    };
    desktop.addEventListener('change', closeDrawer);
    return () => desktop.removeEventListener('change', closeDrawer);
  }, []);

  // Drive the home header directly from scroll distance, without a layout toggle.
  useEffect(() => {
    const getProgress = () => isHome ? Math.min(1, Math.max(0, (window.scrollY - 12) / 180)) : 0;
    // Restored scroll positions and route changes should start at their actual state.
    const initialProgress = getProgress();
    scrollProgress.jump(initialProgress);
    easedProgress.jump(initialProgress);
    const update = () => {
      if (isHome) scrollProgress.set(getProgress());
      else setIsScrolled(window.scrollY > 12);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [isHome, scrollProgress, easedProgress]);

  useEffect(() => {
    const header = headerRef.current;
    if (!header || !isHome) return;

    // Sample the section at the centre of the fixed bar, including long sticky runways.
    const surfaces = Array.from(document.querySelectorAll<HTMLElement>(
      'main section:not(section section), main [data-nav-surface], main + footer'
    )).reverse();
    let observer: IntersectionObserver;
    const observe = () => {
      observer?.disconnect();
      const line = Math.floor(header.offsetHeight / 2);
      const visible = new Set<Element>();
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        // A nested surface, such as the mobile hero stats, takes precedence.
        const section = surfaces.find(element => visible.has(element));
        const background = section && getComputedStyle(section).backgroundColor;
        const fill = background && background !== 'rgba(0, 0, 0, 0)' ? background : 'rgb(255, 255, 255)';
        const [red, green, blue] = (fill.match(/[\d.]+/g) ?? []).map(Number);
        const dark = .2126 * red + .7152 * green + .0722 * blue < 128;
        header.style.setProperty('--use-light-logo', dark && section?.closest('[data-nav-hero]') ? '1' : '0');
        header.style.setProperty('--header-tone', dark ? '0' : '1');
        header.style.setProperty('--header-fill', fill);
      }, { rootMargin: `-${line}px 0px -${Math.max(0, document.documentElement.clientHeight - line - 1)}px 0px` });
      surfaces.forEach(element => observer.observe(element));
    };
    observe();
    window.addEventListener('resize', observe);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', observe);
      header.style.removeProperty('--use-light-logo');
      header.style.removeProperty('--header-tone');
      header.style.removeProperty('--header-fill');
    };
  }, [isHome]);

  // Lock body scroll + Escape key when the drawer is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevRootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevRootOverflow;
      lenis?.start();
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileMenuOpen, lenis]);

  const navLinks = MAIN_NAV_LINKS.map((link) => {
    let active = false;
    if (link.href === '/') {
      active = pathname === '/';
    } else if (link.href === '/products') {
      active = pathname === '/products' || !!pathname?.startsWith('/products/');
    } else if (link.href === '/brands') {
      active = !!pathname?.startsWith('/brands');
    } else {
      active = pathname === link.href.split('#')[0];
    }
    return {
      href: link.href,
      label: t(link.labelKey),
      active,
      hasDropdown: link.hasDropdown,
    };
  });

  // Keep the highlight local to its nav item so it never travels outside the header.
  const activeHref = navLinks.find((l) => l.active)?.href ?? null;
  const pillHref = hoveredHref ?? activeHref;

  /* Light navigation over the hero; dark navigation on the floating surface. */
  const desktopLinkClass = (href: string) => {
    const on = pillHref === href;
    const color = isHeroOverlay
      ? on ? 'text-white' : 'text-white/85 hover:text-white'
      : on ? 'text-[#30291d]' : 'text-[#625e55] hover:text-[#30291d]';
    return `${styles.navLink} relative z-10 inline-flex whitespace-nowrap type-navigation items-center gap-1.5 rounded-full px-3.5 py-2.5 font-semibold no-underline transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17b29] ${color}`;
  };

  /* Static soft-gold capsule for the active or hovered destination. */
  const renderPill = (href: string) =>
    pillHref === href ? (
      <span
        aria-hidden="true"
        className={`${styles.activePill} pointer-events-none absolute inset-0 -z-10 rounded-full border ${isHeroOverlay ? 'border-white/15 bg-white/10' : 'border-[#c7a453]/25 bg-[#edce83]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]'}`}
      />
    ) : null;

  const quoteBtnClass = `${QUOTE_BTN_BASE} border border-[#cda447]/40 bg-linear-to-br from-[#f4d990] to-[#e6bb58] text-[#30291d] shadow-[0_4px_14px_-6px_rgba(144,105,25,0.4)] hover:from-[#f8e3ae] hover:to-[#edc76e] focus-visible:outline-[#a17b29]`;
  const quoteCircleClass =
    'grid size-8 place-items-center rounded-full bg-[#302d26] text-[#f4d990] transition-transform duration-200 group-hover:scale-105';

  const langTheme = isHome
    ? styles.language
    : '[&_.uiverse-lang-trigger]:border-[var(--shiva-control-border)]/35! [&_.uiverse-lang-trigger]:bg-white/40! [&_.uiverse-lang-trigger]:text-[var(--shiva-control-text)]! [&_.uiverse-lang-trigger]:shadow-none! [&_.uiverse-lang-trigger]:rounded-full! [&_.uiverse-lang-trigger:hover]:border-[var(--shiva-control-focus)]! [&_.uiverse-trigger-icon]:text-[#967129]! [&_.uiverse-trigger-chevron]:text-[#7a715f]!';

  return (
    <motion.header
      ref={headerRef}
      data-product-detail={isProductDetail || undefined}
      className={`site-header-navbar pointer-events-none fixed inset-x-0 top-0 z-[999] box-border ${isHome ? styles.home : styles.innerPage}`}
      style={{ '--header-progress': headerProgress } as MotionStyle}
    >
      <div className={`${styles.surface} ${isHome ? '' : styles.innerSurface} pointer-events-auto relative mx-auto box-border ${isHome ? '' : isScrolled ? 'shadow-[0_8px_32px_-18px_rgba(71,55,24,0.22)]' : 'shadow-[0_4px_24px_-16px_rgba(71,55,24,0.12)]'}`}>
        <div
          aria-hidden="true"
          className={`${styles.backdrop} pointer-events-none absolute inset-0 -z-10 ${isHome ? '' : `backdrop-blur-2xl transition-colors duration-300 ${isScrolled ? 'bg-[#fffaf0]/90' : 'bg-[#fffaf0]/75'}`}`}
        />
        <div className={`${styles.content} site-container relative mx-auto flex h-[68px] items-center justify-between gap-6 max-[768px]:h-14`}>
          <div className="flex shrink-0 items-center" ref={logoRef}>
            <Link
              href="/"
              className="relative inline-flex items-center transition-transform duration-300 hover:scale-[1.02]"
            >
              <Image
                src={siteConfig.logoUrl}
                alt={t('common.logo_alt', { company: siteConfig.name })}
                width={180}
                height={52}
                priority
                className={`${styles.logo} brand-logo-img h-11 w-auto object-contain max-[768px]:h-9`}
              />
              {isHome && (
                <Image
                  src={siteConfig.logoDarkUrl}
                  alt=""
                  aria-hidden="true"
                  width={180}
                  height={52}
                  loading="eager"
                  className={`${styles.lightLogo} pointer-events-none absolute inset-0 h-full w-full object-contain`}
                />
              )}
            </Link>
          </div>

          {/* Center: grouped navigation with a sliding gold capsule */}
          <nav
            className="flex shrink-0 items-center gap-0.5 border border-transparent p-1 max-[1360px]:hidden"
            aria-label={t('navbar.main_navigation')}
            onMouseLeave={() => setHoveredHref(null)}
          >
            {navLinks.map((item) => {
              if (item.hasDropdown) {
                return (
                  <div
                    key={item.href}
                    className="relative flex items-center"
                    ref={dropdownRef}
                    onMouseEnter={() => {
                      handleDropdownEnter();
                      setHoveredHref(item.href);
                    }}
                    onMouseLeave={handleDropdownLeave}
                    onBlur={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget)) setProductsDropdownOpen(false);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.preventDefault();
                        dropdownRef.current?.querySelector('a')?.focus();
                        setProductsDropdownOpen(false);
                      }
                    }}
                  >
                    <Link href={item.href} className={desktopLinkClass(item.href)} onFocus={handleDropdownEnter}>
                      {renderPill(item.href)}
                      <span>{item.label}</span>
                      <IconChevronDown
                        size={14}
                        stroke={2.5}
                        className={`${styles.chevron} shrink-0 transition-transform duration-200 ${productsDropdownOpen ? 'rotate-180' : ''} ${isHeroOverlay ? 'text-white/75' : productsDropdownOpen ? 'text-[#967129]' : 'text-[#7a715f]'}`}
                      />
                    </Link>

                    <AnimatePresence>
                      {productsDropdownOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 10, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 8, scale: 0.98 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="fixed top-[88px] left-1/2 z-[999] -translate-x-1/2"
                        >
                          <NavMegaMenu
                            isOpen={productsDropdownOpen}
                            onClose={() => setProductsDropdownOpen(false)}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={desktopLinkClass(item.href)}
                  onClick={(event) => handleNavClick(event, item.href)}
                  data-managed-scroll={item.href.startsWith('/contact') ? '' : undefined}
                  onMouseEnter={() => setHoveredHref(item.href)}
                >
                  {renderPill(item.href)}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Language + CTA + mobile toggle */}
          <div className="flex shrink-0 items-center gap-3">
            <div className={`max-[1360px]:hidden ${langTheme}`}>
              <LanguageSwitcher />
            </div>

            <motion.div
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              className="max-[1360px]:hidden"
            >
              <Link href="/contact#contact-form" className={quoteBtnClass} data-managed-scroll onClick={(event) => handleNavClick(event, '/contact#contact-form')}>
                <span>{t('navbar.request_a_quote')}</span>
                <span className={quoteCircleClass}>
                  <IconArrowUpRight size={18} />
                </span>
              </Link>
            </motion.div>

            <motion.button
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={() => {
                setMobileMenuOpen((open) => !open);
                setMobileProductsOpen(false);
              }}
              className={`${styles.menuToggle} hidden size-11 cursor-pointer items-center justify-center rounded-full border border-[var(--shiva-control-border)]/40 bg-white/40 text-black transition-colors hover:border-[var(--shiva-control-focus)] hover:bg-[#edce83]/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17b29] max-[1360px]:flex`}
              aria-label={t('navbar.toggle_menu')}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
            >
              {mobileMenuOpen ? <IconX size={22} /> : <IconMenu2 size={22} />}
            </motion.button>
          </div>
        </div>
      </div>

      <MobileNavigationDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        productsOpen={mobileProductsOpen}
        onProductsToggle={() => setMobileProductsOpen((open) => !open)}
        links={navLinks}
        categories={catalog.categories}
        onNavigate={handleNavClick}
      />
    </motion.header>
  );
}
