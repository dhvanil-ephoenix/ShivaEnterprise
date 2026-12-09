'use client';

import './app-select.css';

import React, { useState, useRef, useEffect, useId } from 'react';
import { IconChevronDown, IconCheck } from '@tabler/icons-react';

export interface AppSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  flag?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface AppSelectProps {
  options: (AppSelectOption | string)[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  dropdownClassName?: string;
  id?: string;
  name?: string;
  ariaLabel?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'country-code' | 'compact' | 'highlight';
  required?: boolean;
  align?: 'left' | 'right';
  maxHeight?: number | string;
  style?: React.CSSProperties;
}

export function AppSelect({
  options,
  value,
  onChange,
  placeholder = 'Select...',
  disabled = false,
  className = '',
  triggerClassName = '',
  dropdownClassName = '',
  id,
  name,
  ariaLabel,
  size = 'md',
  variant = 'default',
  required = false,
  align = 'left',
  maxHeight = '280px',
  style,
}: AppSelectProps) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  // Normalize options into AppSelectOption format
  const normalizedOptions: AppSelectOption[] = options.map((opt) => {
    if (typeof opt === 'string') {
      return { value: opt, label: opt };
    }
    return opt;
  });

  const selectedOption = normalizedOptions.find((opt) => opt.value === value);

  // Click outside to close
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (e.key === 'Escape') {
      setIsOpen(false);
      return;
    }

    if (e.key === 'ArrowDown' || e.key === 'Down') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(0);
      } else {
        setHighlightedIndex((prev) => (prev < normalizedOptions.length - 1 ? prev + 1 : 0));
      }
      return;
    }

    if (e.key === 'ArrowUp' || e.key === 'Up') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(normalizedOptions.length - 1);
      } else {
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : normalizedOptions.length - 1));
      }
      return;
    }

    if ((e.key === 'Enter' || e.key === ' ') && isOpen && highlightedIndex >= 0) {
      e.preventDefault();
      const target = normalizedOptions[highlightedIndex];
      if (target && !target.disabled) {
        onChange(target.value);
        setIsOpen(false);
      }
    }
  };

  const handleSelect = (val: string, isDisabled?: boolean) => {
    if (isDisabled) return;
    onChange(val);
    setIsOpen(false);
  };

  // Determine display label
  const displayLabel = selectedOption ? (
    <span className="app-select-val-row">
      {selectedOption.flag && <span className="app-select-flag">{selectedOption.flag}</span>}
      {selectedOption.icon && <span className="app-select-icon">{selectedOption.icon}</span>}
      <span className="app-select-label-text">{selectedOption.label}</span>
    </span>
  ) : (
    <span className="app-select-placeholder">{placeholder}</span>
  );

  return (
    <div
      ref={containerRef}
      className={`app-select-root size-${size} variant-${variant} ${isOpen ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''
        } ${className}`}
      style={style}
      onKeyDown={handleKeyDown}
    >
      {/* Hidden input for standard form integration */}
      {name && (
        <input
          type="hidden"
          name={name}
          value={value}
          required={required && !value}
        />
      )}

      {/* Select Trigger Button */}
      <button
        id={selectId}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || placeholder}
        className={`app-select-trigger ${triggerClassName}`}
      >
        <div className="app-select-display">{displayLabel}</div>

        <div className="app-select-chevron-box" aria-hidden="true">
          <IconChevronDown
            size={size === 'sm' ? 14 : size === 'lg' ? 18 : 16}
            stroke={2.5}
            className={`app-select-chevron ${isOpen ? 'rotate-open' : ''}`}
          />
        </div>
      </button>

      {/* Custom Theme Dropdown Menu */}
      {isOpen && (
        <div
          ref={listRef}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={selectId}
          data-lenis-prevent
          className={`app-select-dropdown align-${align} ${dropdownClassName}`}
          style={{ maxHeight }}
        >
          <div className="app-select-options-wrap">
            {normalizedOptions.map((opt, index) => {
              const isSelected = opt.value === value;
              const isHighlighted = highlightedIndex === index;

              return (
                <div
                  key={`${opt.value}-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={opt.disabled}
                  className={`app-select-item ${isSelected ? 'is-selected' : ''} ${isHighlighted ? 'is-highlighted' : ''
                    } ${opt.disabled ? 'is-disabled' : ''}`}
                  onClick={() => handleSelect(opt.value, opt.disabled)}
                  onMouseEnter={() => setHighlightedIndex(index)}
                >
                  <div className="app-select-item-left">
                    {opt.flag && <span className="app-select-flag">{opt.flag}</span>}
                    {opt.icon && <span className="app-select-icon">{opt.icon}</span>}
                    <div className="app-select-item-text-group">
                      <span className="app-select-item-label">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="app-select-item-sublabel">{opt.sublabel}</span>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <span className="app-select-item-check" aria-hidden="true">
                      <IconCheck size={16} stroke={3} />
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}

