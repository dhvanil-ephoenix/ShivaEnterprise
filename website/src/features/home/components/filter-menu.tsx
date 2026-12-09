'use client';

import { useState, useEffect, useLayoutEffect, useRef, useId } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { IconFilter, IconCheck } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { TABS, type Tab, type CategoryItem } from '@/config/categories';
import { getFilterMenuPosition } from './filter-menu-position';

const pad = (n: number) => String(n).padStart(2, '0');
const itemsFor = (tab: Tab, items: readonly CategoryItem[]) =>
  tab === 'all' ? items : items.filter((item) => item.group === tab);

export function FilterMenu({
  tab,
  onChange,
  items,
}: {
  tab: Tab;
  onChange: (t: Tab) => void;
  items: readonly CategoryItem[];
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<ReturnType<typeof getFilterMenuPosition> | null>(null);
  const menuId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const directionRef = useRef<'up' | 'down'>('up');

  useEffect(() => {
    let lastY = window.scrollY;
    const trackDirection = () => {
      const nextY = window.scrollY;
      if (Math.abs(nextY - lastY) < 2) return;
      directionRef.current = nextY > lastY ? 'down' : 'up';
      lastY = nextY;
    };
    window.addEventListener('scroll', trackDirection, { passive: true });
    return () => window.removeEventListener('scroll', trackDirection);
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    let frame = 0;
    const updatePosition = () => {
      if (!buttonRef.current || !contentRef.current) return;
      const trigger = buttonRef.current.getBoundingClientRect();
      const visual = window.visualViewport;
      const viewportTop = visual?.offsetTop ?? 0;
      const viewportLeft = visual?.offsetLeft ?? 0;
      const header = document.querySelector('.site-header-navbar')?.getBoundingClientRect();
      const viewport = {
        top: Math.max(viewportTop + 12, header && header.top <= viewportTop ? header.bottom + 12 : 0),
        bottom: viewportTop + (visual?.height ?? window.innerHeight) - 12,
        left: viewportLeft + 12,
        right: viewportLeft + (visual?.width ?? window.innerWidth) - 12,
      };
      if (trigger.bottom <= viewport.top || trigger.top >= viewport.bottom) {
        setOpen(false);
        return;
      }
      const next = getFilterMenuPosition({
        trigger,
        menu: { width: 270, height: contentRef.current.scrollHeight },
        viewport,
        direction: directionRef.current,
      });
      if (next.maxHeight < 48) {
        setOpen(false);
        return;
      }
      setPosition(next);
    };

    updatePosition();
    const scheduleUpdate = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updatePosition);
    };
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    window.visualViewport?.addEventListener('resize', scheduleUpdate);
    window.visualViewport?.addEventListener('scroll', scheduleUpdate);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      window.visualViewport?.removeEventListener('resize', scheduleUpdate);
      window.visualViewport?.removeEventListener('scroll', scheduleUpdate);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (
        wrapRef.current?.contains(e.target as Node) ||
        menuRef.current?.contains(e.target as Node)
      ) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeTab = TABS.find((item) => item.id === tab);
  const activeLabel = tab === 'all'
    ? (t('home.categories.all_machinery'))
    : (activeTab ? (t(activeTab.labelKey)) : '');

  return (
    <div ref={wrapRef} className="relative inline-block">
      <button
        ref={buttonRef}
        type="button"
        id={`${menuId}-trigger`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${menuId}-menu`}
        aria-label={`${t('home.categories.filter_categories')}: ${activeLabel}`}
        onClick={() => setOpen((prev) => !prev)}
        className="group relative grid size-12 cursor-pointer place-items-center rounded-full bg-[var(--shiva-gold)] text-[var(--shiva-ink)] transition-colors duration-200 hover:bg-[var(--shiva-white)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shiva-gold)] sm:size-14"
      >
        <span className="grid size-9 place-items-center rounded-full transition-transform duration-200 group-hover:scale-105 sm:size-10">
          <IconFilter size={20} stroke={2.2} />
        </span>
        {tab !== 'all' && (
          <span
            className="absolute -right-0.5 -top-0.5 size-3.5 rounded-full border-2 border-[var(--shiva-ink)] bg-[var(--shiva-white)]"
            aria-hidden="true"
          />
        )}
      </button>

      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={menuRef}
              id={`${menuId}-menu`}
              role="menu"
              aria-labelledby={`${menuId}-trigger`}
              initial={{ opacity: 0, scale: 0.94, y: position?.placement === 'bottom' ? 8 : -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: position?.placement === 'bottom' ? 6 : -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              style={{
                top: position?.top ?? 0,
                left: position?.left ?? 0,
                visibility: position ? 'visible' : 'hidden',
                maxHeight: position ? `${position.maxHeight}px` : undefined,
              }}
              className="fixed z-[99999] w-[270px] rounded-3xl p-2 text-white shadow-[0_24px_60px_-12px_rgba(0,0,0,0.65)] ring-1 ring-white/10 [filter:drop-shadow(0_16px_24px_rgba(0,0,0,0.4))]"
            >
              <div
                ref={contentRef}
                className="flex flex-col gap-1 rounded-[20px] bg-[var(--shiva-ink)] p-1.5"
              >
                <div className="flex items-center justify-between px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-white/50">
                  <span>{t('home.categories.select_category')}</span>
                  <span className="tabular-nums text-[var(--shiva-gold)]">
                    {itemsFor(tab, items).length} / {items.length}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  {/* Option: All */}
                  <motion.button
                    type="button"
                    role="menuitemradio"
                    aria-checked={tab === 'all'}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      onChange('all');
                      setOpen(false);
                      buttonRef.current?.focus({ preventScroll: true });
                    }}
                    className={`group flex w-full cursor-pointer items-center gap-3 rounded-2xl border-0 py-2 pl-2 pr-3 text-left text-sm font-bold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--shiva-gold)] ${tab === 'all'
                        ? 'bg-[var(--shiva-gold)] text-[var(--shiva-ink)]'
                        : 'bg-transparent text-white/80 hover:bg-white/10 hover:text-white'
                      }`}
                  >
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-xl transition-colors duration-200 ${tab === 'all'
                          ? 'bg-[var(--shiva-ink)] text-[var(--shiva-gold)]'
                          : 'bg-white/10 text-white/80 group-hover:bg-[var(--shiva-ivory)] group-hover:text-[var(--shiva-ink)]'
                        }`}
                    >
                      <IconFilter size={18} stroke={2} />
                    </span>
                    <span className="flex-1 leading-tight">{t('home.categories.all_machinery')}</span>
                    <span
                      className={`grid min-w-7 place-items-center rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${tab === 'all' ? 'bg-black/10 text-[var(--shiva-ink)]' : 'bg-white/10 text-white/60'
                        }`}
                    >
                      {pad(items.length)}
                    </span>
                    <span className="grid size-4 place-items-center">
                      {tab === 'all' && <IconCheck size={16} stroke={3} className="text-[var(--shiva-ink)]" />}
                    </span>
                  </motion.button>

                  {/* Tabs: Construction / Agriculture */}
                  {TABS.map((tb) => {
                    const selected = tab === tb.id;
                    const Icon = tb.icon;
                    return (
                      <motion.button
                        key={tb.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          onChange(tb.id);
                          setOpen(false);
                          buttonRef.current?.focus({ preventScroll: true });
                        }}
                        className={`group flex w-full cursor-pointer items-center gap-3 rounded-2xl border-0 py-2 pl-2 pr-3 text-left text-sm font-bold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--shiva-gold)] ${selected
                            ? 'bg-[var(--shiva-gold)] text-[var(--shiva-ink)]'
                            : 'bg-transparent text-white/80 hover:bg-white/10 hover:text-white'
                          }`}
                      >
                        <span
                          className={`grid size-9 shrink-0 place-items-center rounded-xl transition-colors duration-200 ${selected
                              ? 'bg-[var(--shiva-ink)] text-[var(--shiva-gold)]'
                              : 'bg-white/10 text-white/80 group-hover:bg-[var(--shiva-ivory)] group-hover:text-[var(--shiva-ink)]'
                            }`}
                        >
                          <Icon size={18} stroke={2} />
                        </span>

                        <span className="flex-1 leading-tight">{t(tb.labelKey)}</span>

                        <span
                          className={`grid min-w-7 place-items-center rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${selected ? 'bg-black/10 text-[var(--shiva-ink)]' : 'bg-white/10 text-white/60'
                            }`}
                        >
                          {pad(itemsFor(tb.id, items).length)}
                        </span>

                        <span className="grid size-4 place-items-center">
                          {selected && <IconCheck size={16} stroke={3} className="text-[var(--shiva-ink)]" />}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
