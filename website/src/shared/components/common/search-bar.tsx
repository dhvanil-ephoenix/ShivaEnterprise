'use client';

import { useCatalog } from '@/context/catalog-context';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import { IconSearch, IconX, IconChevronRight, IconTractor, IconTag, IconCpu } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { buildProductsUrl } from '@/lib/catalog-navigation';
import { buildSearchCatalog, searchCatalogItems, SearchItem, SearchItemType } from '@/lib/search-catalog';
import { motion, AnimatePresence } from 'framer-motion';

export interface SearchBarProps {
  placeholder?: string;
  className?: string;
  variant?: 'header' | 'mobile' | 'inline' | 'catalog';
  autoFocus?: boolean;
  onSearchComplete?: () => void;
  width?: string | number;
  value?: string;
  onChange?: (val: string) => void;
  onClear?: () => void;
  showDropdown?: boolean;
}

export function SearchBar({
  placeholder,
  className = '',
  variant = 'header',
  autoFocus = false,
  onSearchComplete,
  width,
  value: controlledValue,
  onChange: controlledOnChange,
  onClear: controlledOnClear,
  showDropdown = true,
}: SearchBarProps) {
  const router = useRouter();
  const catalog = useCatalog();
  const searchItems = React.useMemo(() => buildSearchCatalog(catalog), [catalog]);
  const { t } = useLanguage();

  const isControlled = controlledValue !== undefined && controlledOnChange !== undefined;

  const [internalQuery, setInternalQuery] = useState('');
  const query = isControlled ? controlledValue : internalQuery;

  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [suggestions, setSuggestions] = useState<SearchItem[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const defaultPlaceholder = t('search.search_products_brands_or_models');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (isControlled) {
      controlledOnChange(val);
    } else {
      setInternalQuery(val);
    }
  };

  const handleClear = () => {
    if (isControlled) {
      if (controlledOnClear) {
        controlledOnClear();
      } else {
        controlledOnChange('');
      }
    } else {
      setInternalQuery('');
    }
    setIsOpen(false);
    inputRef.current?.focus();
  };

  useEffect(() => {
    if (showDropdown && query.trim().length > 0) {
      const { results } = searchCatalogItems(query.trim(), 8, searchItems);
      setSuggestions(results);
      setIsOpen(results.length > 0);
      setSelectedIndex(-1);
    } else {
      setSuggestions([]);
      setIsOpen(false);
      setSelectedIndex(-1);
    }
  }, [query, showDropdown, searchItems]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectItem = useCallback(
    (item: SearchItem) => {
      setIsOpen(false);
      if (!isControlled) {
        setInternalQuery('');
      }
      if (onSearchComplete) onSearchComplete();
      router.push(item.href);
    },
    [router, onSearchComplete, isControlled]
  );

  const handleFormSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = query.trim();
      if (!trimmed) return;

      if (selectedIndex >= 0 && suggestions[selectedIndex]) {
        handleSelectItem(suggestions[selectedIndex]);
        return;
      }

      const { exactItem, results } = searchCatalogItems(trimmed, 5, searchItems);

      if (exactItem) {
        handleSelectItem(exactItem);
      } else if (results.length > 0) {
        handleSelectItem(results[0]);
      } else {
        setIsOpen(false);
        if (onSearchComplete) onSearchComplete();
        router.push(buildProductsUrl({ query: trimmed }));
      }
    },
    [query, selectedIndex, suggestions, handleSelectItem, onSearchComplete, router, searchItems]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const getBadgeStyle = (type: SearchItemType) => {
    switch (type) {
      case 'category':
        return { bg: 'var(--shiva-paper)', color: '#52524B', label: t('search.category') };
      case 'brand':
        return { bg: '#eeefe9', color: 'var(--shiva-olive-dark)', label: t('search.brand') };
      case 'model':
        return { bg: '#DCFCE7', color: '#15803D', label: t('search.model') };
    }
  };

  const getTypeIcon = (type: SearchItemType) => {
    switch (type) {
      case 'category':
        return <IconTag size={14} />;
      case 'brand':
        return <IconTractor size={14} />;
      case 'model':
        return <IconCpu size={14} />;
    }
  };

  return (
    <div
      ref={containerRef}
      className={`common-search-wrapper ${variant} relative inline-block ${variant === 'header' ? 'w-[clamp(150px,16vw,260px)] max-w-[260px] max-[768px]:w-full' : ''
        } ${variant === 'mobile' ? 'w-full' : ''} ${variant === 'inline' ? 'w-full max-w-[480px]' : ''
        } ${variant === 'catalog' ? 'w-full max-w-[440px]' : ''} ${className}`}
      style={width ? { width } : undefined}
    >
      <form
        onSubmit={handleFormSubmit}
        className="relative flex h-10 w-full items-center rounded-full border border-slate-200 bg-white/90 pr-3 pl-4 transition-all duration-200 focus-within:border-amber-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-amber-500/15"
        role="search"
      >
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleInputChange}
          onFocus={() => {
            if (showDropdown && query.trim().length > 0 && suggestions.length > 0) {
              setIsOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || defaultPlaceholder}
          className="w-full border-0 bg-transparent text-[13.5px] text-slate-800 outline-none placeholder:text-[13px] placeholder:text-slate-400"
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck="false"
          aria-label={placeholder || defaultPlaceholder}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
        />

        {query.trim().length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="mr-1 flex cursor-pointer items-center justify-center rounded-full border-0 bg-slate-100 p-1 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800"
            aria-label={t('search.clear_input')}
          >
            <IconX size={14} />
          </button>
        )}

        <button
          type="submit"
          className="flex shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-1 text-slate-500 transition-transform duration-200 hover:scale-110 hover:text-amber-600"
          aria-label={t('search.submit_search')}
        >
          <IconSearch size={16} stroke={2.2} />
        </button>
      </form>

      {/* Auto-complete Suggestions Dropdown with Framer Motion */}
      <AnimatePresence>
        {showDropdown && isOpen && suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-[calc(100%+8px)] right-0 left-0 z-[1050] min-w-[320px] overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_16px_40px_-6px_rgba(15,23,42,0.18),0_4px_12px_rgba(15,23,42,0.08)] backdrop-blur-xl max-[768px]:min-w-full"
            role="listbox"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-3.5 py-2 text-[11px] font-semibold text-slate-500">
              <span>{t('search.suggestions_jump_directly_to_item')}</span>
              <span className="rounded border border-slate-200 bg-white px-1.5 py-px font-mono text-[10px] text-slate-400">
                {t('search.enter_hint')}
              </span>
            </div>

            <ul className="m-0 max-h-[380px] list-none overflow-y-auto px-0 py-1.5">
              {suggestions.map((item, index) => {
                const badge = getBadgeStyle(item.type);
                const isSelected = selectedIndex === index;

                return (
                  <li
                    key={item.id}
                    role="option"
                    aria-selected={isSelected}
                    className={`group flex cursor-pointer items-center gap-3 border-l-[3px] px-3.5 py-2 transition-colors duration-150 hover:border-amber-500 hover:bg-amber-50/80 ${isSelected ? 'border-amber-500 bg-amber-50/80' : 'border-transparent'
                      }`}
                    onClick={() => handleSelectItem(item)}
                    onMouseEnter={() => setSelectedIndex(index)}
                  >
                    {/* Left: Thumbnail / Icon */}
                    <div className="flex h-[34px] w-11 shrink-0 items-center justify-center overflow-hidden">
                      {item.imageUrl ? (
                        <SafeImage
                          src={item.imageUrl}
                          transparentProduct
                          alt={item.title}
                          width={44}
                          height={34}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex items-center justify-center text-slate-400">{getTypeIcon(item.type)}</div>
                      )}
                    </div>

                    {/* Middle: Details */}
                    <div className="min-w-0 flex-1">
                      <div className="mb-0.5 flex items-center gap-1.5">
                        <span className="truncate text-[13.5px] font-semibold text-slate-900 group-hover:text-amber-900">
                          {item.title}
                        </span>
                        <span
                          className="shrink-0 rounded-full px-1.5 py-[1.5px] text-[9.5px] font-bold tracking-[0.04em]"
                          style={{ backgroundColor: badge.bg, color: badge.color }}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <div className="truncate text-[11.5px] text-slate-500">
                        {item.productCount !== undefined ? `${item.productCount} ${t('common.models')}` : (item.subtitle)}
                      </div>
                    </div>

                    {/* Right: Direct Arrow */}
                    <div
                      className={`flex items-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-amber-600 ${isSelected ? 'translate-x-0.5 text-amber-600' : 'text-slate-300'
                        }`}
                    >
                      <IconChevronRight size={16} />
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-slate-100 bg-slate-50/80 px-3.5 py-2 text-center text-[11px] text-slate-400">
              <span>{t('search.press_enter_to_view_exact_match')}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
