'use client';

import './app-button.css';

import React from 'react';
import Link from 'next/link';
import { IconArrowUpRight } from '@tabler/icons-react';

export type AppButtonVariant =
  | 'yellow'
  | 'amber'
  | 'gold'
  | 'primary'
  | 'dark'
  | 'secondary'
  | 'white'
  | 'emerald'
  | 'whatsapp'
  | 'play'
  | 'video'
  | 'outline';

export type AppButtonSize = 'sm' | 'md' | 'lg';

export interface AppButtonProps {
  label?: React.ReactNode;
  children?: React.ReactNode;
  href?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
  type?: 'button' | 'submit' | 'reset';
  variant?: AppButtonVariant;
  color?: string; // Custom hex color override for --clr
  size?: AppButtonSize;
  className?: string;
  style?: React.CSSProperties;
  disabled?: boolean;
  target?: string;
  rel?: string;
  icon?: React.ReactNode;
  showIcon?: boolean;
  iconPosition?: 'left' | 'right';
  ariaLabel?: string;
  title?: string;
  ariaControls?: string;
}

// Color mapping connected directly to master theme configuration (theme-sections.css)
const VARIANT_COLORS: Record<string, string> = {
  yellow: 'var(--theme-btn-accent, var(--shiva-paper))',
  amber: 'var(--theme-btn-accent, var(--shiva-paper))',
  gold: 'var(--theme-btn-accent, var(--shiva-paper))',
  primary: 'var(--theme-btn-accent, var(--shiva-paper))',
  purple: 'var(--theme-accent-color, var(--shiva-olive))',
  accent: 'var(--theme-accent-color, var(--shiva-olive))',
  dark: 'var(--shiva-ink, var(--shiva-ink))',
  secondary: 'var(--shiva-ink-soft, var(--shiva-ink-soft))',
  emerald: '#00AD54',
  whatsapp: '#25D366',
  white: 'var(--shiva-paper)',
  play: 'var(--theme-btn-accent, var(--shiva-paper))',
  video: 'var(--theme-btn-accent, var(--shiva-paper))',
  outline: 'var(--theme-btn-accent, var(--shiva-paper))',
};

/**
 * Common Master Animated Button Component
 * Built for Next.js & Tailwind CSS using the Uiverse.io slide animation:
 * - Rounded pill shape (`rounded-[1.5rem]`)
 * - Sliding decor background on hover (`-translate-x-full` to `translate-x-0`)
 * - A shared circular action icon with a diagonal-to-right hover motion
 * - Default lite yellow accent color (var(--shiva-paper))
 * - Support for links (Next.js Link or external <a>) and button actions
 * - Smooth color transition on text and icon
 */
export function AppButton({
  label,
  children,
  href,
  onClick,
  type = 'button',
  variant = 'yellow',
  color: customColor,
  size = 'md',
  className = '',
  style,
  disabled = false,
  target,
  rel,
  icon,
  showIcon = true,
  iconPosition = 'right',
  ariaLabel,
  title,
  ariaControls,
}: AppButtonProps) {
  const content = label ?? children ?? 'Click Here';

  // Determine accent color connected to master theme
  const resolvedColor = customColor || VARIANT_COLORS[variant] || 'var(--theme-btn-accent, var(--shiva-paper))';

  // Size configurations
  const sizeStyles = {
    sm: {
      btn: 'text-xs min-h-[34px]',
      icon: 'w-7 h-7',
      text: 'py-[2px] px-3.5',
    },
    md: {
      btn: 'text-sm min-h-[42px]',
      icon: 'w-9 h-9',
      text: 'py-[3px] px-5',
    },
    lg: {
      btn: 'text-base min-h-[48px]',
      icon: 'w-[42px] h-[42px]',
      text: 'py-1 px-6',
    },
  }[size] || {
    btn: 'text-sm min-h-[42px]',
    icon: 'w-9 h-9',
    text: 'py-[3px] px-5',
  };

  // Variant styling:
  // - yellow/amber/gold/primary: White pill with dark circular action icon
  // - dark/secondary: Dark pill with a white circular action icon
  // - emerald/whatsapp: White pill with green icon capsule
  const isDarkVariant = variant === 'dark' || variant === 'secondary';

  const defaultBg = isDarkVariant ? 'var(--shiva-ink, var(--shiva-ink))' : 'var(--shiva-white)';
  const defaultText = isDarkVariant ? 'var(--shiva-white)' : 'var(--shiva-ink, var(--shiva-ink))';
  const normalizedAccent = resolvedColor.toLowerCase();
  const isPaleAccent = normalizedAccent.includes('--theme-btn-accent') ||
    ['var(--shiva-paper)', '#f0f0eb', '#e2e8f0', 'var(--shiva-white)'].includes(normalizedAccent);
  const accentText = isPaleAccent ? '#171717' : 'var(--shiva-white)';
  const defaultHoverText = accentText;
  const iconBackground = isDarkVariant ? 'var(--shiva-white)' : 'var(--shiva-ink, var(--shiva-ink))';
  const iconForeground = isDarkVariant ? 'var(--shiva-ink, var(--shiva-ink))' : 'var(--shiva-white)';

  // Base Tailwind button classes
  const baseButtonClasses = `
    common-animated-button
    group
    relative
    inline-flex
    items-center
    w-fit
    overflow-hidden
    rounded-full
    no-underline
    leading-none
    border-0
    cursor-pointer
    select-none
    shadow-[0_4px_14px_rgba(0,0,0,0.06)]
    transition-all
    duration-200
    hover:shadow-[0_6px_20px_rgba(0,0,0,0.1)]
    active:scale-[0.98]
    disabled:opacity-60
    disabled:cursor-not-allowed
    disabled:pointer-events-none
    ${sizeStyles.btn}
    ${className}
  `.replace(/\s+/g, ' ').trim();

  // Internal button structure matching Uiverse sliding decor pattern
  const innerMarkup = (
    <>
      {/* 1. Sliding Decor Background Layer (animates from left to right on hover) */}
      <span
        className="button-decor absolute inset-0 -translate-x-full transition-transform duration-300 ease-out z-0 pointer-events-none group-hover:translate-x-0"
        style={{ backgroundColor: resolvedColor }}
        aria-hidden="true"
      />

      {/* 2. Button Content */}
      <div className="button-content relative z-10 flex items-center font-semibold overflow-hidden w-full h-full">
        {/* Left Circular Action Icon */}
        {showIcon && iconPosition === 'left' && (
          <div
            className={`button__icon grid place-items-center flex-shrink-0 transition-colors duration-200 ${sizeStyles.icon}`}
            style={{
              backgroundColor: iconBackground,
              color: iconForeground,
            }}
            aria-hidden="true"
          >
            {icon || <IconArrowUpRight className="button-arrow-icon" size={size === 'sm' ? 16 : 18} stroke={2.2} />}
          </div>
        )}

        {/* Text Label */}
        <span
          suppressHydrationWarning
          className={`button__text inline-block transition-colors duration-200 whitespace-nowrap overflow-hidden text-ellipsis ${size === 'sm' ? 'button__text--compact' : ''} ${sizeStyles.text} ${showIcon && iconPosition === 'left' ? 'pl-3' : ''
            } ${showIcon && iconPosition === 'right' ? 'pr-3' : ''}`}
        >
          {content}
        </span>

        {/* Right Circular Action Icon */}
        {showIcon && iconPosition === 'right' && (
          <div
            className={`button__icon grid place-items-center flex-shrink-0 transition-colors duration-200 ${sizeStyles.icon}`}
            style={{
              backgroundColor: iconBackground,
              color: iconForeground,
            }}
            aria-hidden="true"
          >
            {icon || <IconArrowUpRight className="button-arrow-icon" size={size === 'sm' ? 16 : 18} stroke={2.2} />}
          </div>
        )}
      </div>

      {/* Scoped CSS Fallback to guarantee exact Uiverse behavior everywhere */}

    </>
  );

  const resolvedStyle = {
    '--app-button-decor': resolvedColor,
    '--app-button-background': defaultBg,
    '--app-button-text': defaultText,
    '--app-button-icon-background': iconBackground,
    '--app-button-icon-text': iconForeground,
    '--app-button-hover-text': defaultHoverText,
    backgroundColor: defaultBg,
    color: defaultText,
    ...style,
  } as React.CSSProperties;

  // Link rendering for Next.js routes
  if (href) {
    const isExternal =
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('tel:') ||
      href.startsWith('mailto:') ||
      href.startsWith('https://wa.me');

    if (isExternal) {
      return (
        <a
          href={href}
          onClick={onClick}
          className={baseButtonClasses}
          style={resolvedStyle}
          target={target}
          rel={rel || (target === '_blank' ? 'noopener noreferrer' : undefined)}
          aria-label={ariaLabel}
          title={title}
          aria-controls={ariaControls}
        >
          {innerMarkup}
        </a>
      );
    }

    return (
      <Link
        href={href}
        onClick={onClick}
        className={baseButtonClasses}
        style={resolvedStyle}
        target={target}
        rel={rel}
        aria-label={ariaLabel}
        title={title}
        aria-controls={ariaControls}
      >
        {innerMarkup}
      </Link>
    );
  }

  // Native button rendering
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={baseButtonClasses}
      style={resolvedStyle}
      aria-label={ariaLabel}
      title={title}
      aria-controls={ariaControls}
    >
      {innerMarkup}
    </button>
  );
}

// Named Aliases for seamless drop-in use across the codebase
export const AnimatedButton = AppButton;
export const Button = AppButton;

export default AppButton;
