'use client';

import './typography.css';

import React from 'react';
import { THEME } from '@/design-system/theme';

interface SectionEyebrowProps {
  text: string;
  accentColor?: 'gold' | 'olive' | 'slate';
  darkBg?: boolean;
  className?: string;
}

export function SectionEyebrow({
  text,
  accentColor = 'gold',
  darkBg = false,
  className = '',
}: SectionEyebrowProps) {
  const isSlate = accentColor === 'slate';
  const isOlive = accentColor === 'olive';
  const labelColor = darkBg
    ? THEME.colors.gold
    : isSlate
      ? THEME.colors.textMuted
      : isOlive
        ? THEME.colors.olive
        : THEME.colors.goldDeep;
  return (
    <span
      className={`shiva-eyebrow section-eyebrow-block ${className}`}
      style={{ color: labelColor }}
    >
      {text}
    </span>
  );
}

interface DualColorTitleProps {
  primaryText: string;
  accentText: string;
  suffixText?: string;
  as?: 'h1' | 'h2' | 'h3';
  size?: 'hero' | 'section' | 'compact';
  stacked?: boolean;
  className?: string;
}

export function DualColorTitle({
  primaryText,
  accentText,
  suffixText,
  as = 'h1',
  size = 'hero',
  stacked = true,
  className = '',
}: DualColorTitleProps) {
  const Tag = as;

  const fontSizes = {
    hero: {
      primary: 'var(--type-display-size)',
      accent: 'var(--type-display-size)',
      suffix: '1.25rem',
    },
    section: {
      primary: 'var(--type-section-size)',
      accent: 'var(--type-section-size)',
      suffix: '1.1rem',
    },
    compact: {
      primary: 'var(--type-subheading-size)',
      accent: 'var(--type-subheading-size)',
      suffix: '0.95rem',
    },
  }[size];
  const fontWeights = {
    hero: 'var(--type-display-weight)',
    section: 'var(--type-section-weight)',
    compact: 'var(--type-subheading-weight)',
  }[size];

  return (
    <Tag className={`dual-color-title ${stacked ? 'is-stacked' : 'is-inline'} ${className}`} style={{ '--title-primary-size': fontSizes.primary, '--title-accent-size': fontSizes.accent, '--title-font-weight': fontWeights, '--title-suffix-size': fontSizes.suffix } as React.CSSProperties}>
      <span className="primary-part">{primaryText}</span>
      <span className="accent-part">
        {accentText}
      </span>
      {suffixText && <span className="suffix-part">{suffixText}</span>}

    </Tag>
  );
}

interface BodyTextProps {
  children: React.ReactNode;
  maxLines?: number;
  maxWidth?: string;
  className?: string;
}

export function BodyText({
  children,
  maxLines,
  maxWidth = '540px',
  className = '',
}: BodyTextProps) {
  return (
    <p
      className={`body-narrative-text type-description ${className}`}
      style={{
        maxWidth,
        ...(maxLines
          ? {
            display: '-webkit-box',
            WebkitLineClamp: maxLines,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }
          : {}),
      }}
    >
      {children}

    </p>
  );
}

interface WatermarkNumberProps {
  num: string | number;
  className?: string;
}

export function WatermarkNumber({ num, className = '' }: WatermarkNumberProps) {
  const displayNum = typeof num === 'number' ? String(num).padStart(2, '0') : num;

  return (
    <span className={`watermark-num ${className}`}>
      {displayNum}

    </span>
  );
}
