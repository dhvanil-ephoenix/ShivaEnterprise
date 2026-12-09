/**
- Shiva Enterprise Universal Design System Tokens
- Centralized theme colors, typography rules, and spacing
 */

export const THEME = {
  colors: {
    // Current Shiva palette: charcoal olive, muted olive, warm gold and ivory.
    navy: 'var(--shiva-ink)',
    navyDark: 'var(--shiva-ink-deep)',
    navyLight: 'var(--shiva-ink-soft)',
    gold: 'var(--shiva-gold)',
    goldHover: 'var(--shiva-gold-hover)',
    goldDeep: 'var(--shiva-gold-deep)',
    goldLight: 'var(--shiva-ivory)',
    goldBorder: 'var(--shiva-gold-border)',
    ivory: 'var(--shiva-paper)',
    ivoryLight: 'var(--shiva-ivory)',
    ivorySurface: 'var(--shiva-white)',
    olive: 'var(--shiva-olive)',
    oliveHover: 'var(--shiva-olive-dark)',
    oliveLight: 'var(--shiva-olive-light)',
    oliveBorder: 'var(--shiva-olive-border)',
    // Compatibility aliases for older components; both now use Shiva olive.
    purple: 'var(--shiva-olive)',
    purpleHover: 'var(--shiva-olive-dark)',
    purpleLight: 'var(--shiva-olive-light)',
    purpleBorder: 'var(--shiva-olive-border)',

    // Neutral & Text Colors
    white: 'var(--shiva-white)',
    textMain: 'var(--shiva-ink)',
    textMuted: 'var(--shiva-text-muted)',
    textSecondary: 'var(--shiva-text-secondary)',
    textLight: 'var(--shiva-text-light)',

    // Borders & Dividers
    border: 'var(--shiva-line)',
    borderWarm: 'var(--shiva-gold-border)',
    borderSlate: 'var(--shiva-olive-border)',

    // Watermark & Accents
    watermark: 'var(--shiva-watermark)',
  },

  typography: {
    fontSans: 'var(--font-body, "Plus Jakarta Sans", sans-serif)',
    fontHeading: 'var(--font-heading, "Outfit", sans-serif)',
    sizes: {
      heroTitle: 'var(--type-display-size, clamp(34px, 5vw, 64px))',
      sectionTitle: 'var(--type-section-size, clamp(28px, 3.5vw, 48px))',
      cardTitle: 'var(--type-subheading-size, clamp(18px, 2vw, 24px))',
      lead: 'var(--type-lead-size, 15px)',
      body: 'var(--type-description-size, 14px)',
      compactDescription: 'var(--type-compact-description-size, 13px)',
      helper: 'var(--type-helper-size, 12px)',
      eyebrow: 'var(--type-eyebrow-size, 10px)',
      caption: 'var(--type-caption-size, 11px)',
      statValue: 'var(--type-stat-value-display-size, clamp(1.625rem, 3vw, 3rem))',
      statLabel: 'var(--type-stat-label-display-size, clamp(0.75rem, 0.95vw, 0.875rem))',
      compactStatValue: 'var(--type-stat-value-compact-size, clamp(1.15rem, 2vw, 1.65rem))',
      compactStatLabel: 'var(--type-stat-label-compact-size, clamp(0.64rem, 0.9vw, 0.8rem))',
      button: 'var(--type-button-size, 14px)',
      compactButton: 'var(--type-button-compact-size, 13px)',
    },
  },

  spacing: {
    section: 'var(--space-section-regular, 80px)',
    sectionCompact: 'var(--space-section-compact, 64px)',
    cardPadding: 'var(--space-card-padding, 32px)',
    contentWidth: 'var(--site-container-max, 1400px)',
    wideContentWidth: 'var(--site-container-wide-max, 1400px)',
    proseWidth: 'var(--site-copy-max, 65ch)',
  },

  shadows: {
    card: '0 10px 30px rgba(23, 27, 21, 0.06)',
    cardHover: '0 20px 45px rgba(23, 27, 21, 0.14), 0 0 25px rgba(213, 174, 88, 0.12)',
    pill: '0 4px 15px rgba(213, 174, 88, 0.24)',
    modal: '0 30px 70px rgba(17, 22, 16, 0.42)',
  },

  radius: {
    pill: 'var(--radius-pill, 9999px)',
    control: 'var(--radius-control, 12px)',
    tile: 'var(--radius-tile, 16px)',
    card: 'var(--radius-card, 20px)',
    panel: 'var(--radius-panel, 24px)',
    modal: 'var(--radius-panel, 24px)',
    badge: 'var(--radius-pill, 9999px)',
  },
} as const;

export type ThemeColors = typeof THEME.colors;
