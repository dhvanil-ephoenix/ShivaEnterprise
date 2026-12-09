'use client';

import React, { useState, useEffect } from 'react';
import Image, { ImageProps } from 'next/image';
import { IconPhotoOff, IconTractor } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { getTransparentProductImageUrl } from '@/shared/utils/product-image';
import { isAllowedImageUrl } from '@/config/media';

export type NoImageVariant = 'card' | 'detail' | 'thumbnail' | 'brand' | 'banner' | 'compact';

interface NoImagePlaceholderProps {
  variant?: NoImageVariant;
  label?: string;
  className?: string;
  icon?: 'photo' | 'tractor';
  style?: React.CSSProperties;
}

export function NoImagePlaceholder({
  variant = 'card',
  label,
  className = '',
  icon = 'tractor',
  style,
}: NoImagePlaceholderProps) {
  const { t } = useLanguage();

  const defaultText = label || (t('common.noImage.no_image'));

  const IconComponent = icon === 'photo' ? IconPhotoOff : IconTractor;

  const iconSizes: Record<NoImageVariant, number> = {
    thumbnail: 18,
    compact: 22,
    card: 36,
    brand: 24,
    banner: 48,
    detail: 56,
  };

  return (
    <div
      className={`no-image-placeholder variant-${variant} ${className}`}
      style={style}
      role="img"
      aria-label={defaultText}
    >
      <div className="no-image-inner">
        <div className="no-image-icon-halo">
          <IconComponent
            size={iconSizes[variant]}
            stroke={1.6}
            className="no-image-icon"
          />
        </div>
        {variant !== 'thumbnail' && (
          <span className="no-image-text">{defaultText}</span>
        )}
      </div>

      <style jsx>{`
        .no-image-placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
          min-height: inherit;
          background: linear-gradient(145deg, #fbfbfe 0%, #f1f4f9 100%);
          color: #64748b;
          border-radius: inherit;
          position: relative;
          user-select: none;
          box-sizing: border-box;
          overflow: hidden;
        }

        .no-image-placeholder::before {
          content: '';
          position: absolute;
          inset: 0;
          background: radial-gradient(
            circle at 50% 45%,
            rgba(250, 250, 247, 0.08) 0%,
            rgba(124, 92, 252, 0.04) 50%,
            transparent 75%
          );
          pointer-events: none;
        }

        .no-image-inner {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 8px;
          z-index: 1;
          text-align: center;
        }

        .no-image-icon-halo {
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: var(--radius-pill, 9999px);
          background: rgba(255, 255, 255, 0.75);
          box-shadow: 0 2px 8px -2px rgba(15, 23, 42, 0.08);
          border: 1px solid rgba(226, 232, 240, 0.8);
          padding: 8px;
          transition: transform 0.25s ease;
        }

        .no-image-placeholder:hover .no-image-icon-halo {
          transform: scale(1.05);
        }

        .no-image-text {
          font-family: var(--font-body), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #475569;
          background: rgba(255, 255, 255, 0.85);
          padding: 3px 8px;
          border-radius: var(--radius-control, 12px);
          border: 1px solid rgba(203, 213, 225, 0.6);
        }

        /* Variant specifics */
        .variant-thumbnail {
          min-height: 36px;
          background: #f8fafc;
        }
        .variant-thumbnail .no-image-inner {
          padding: 2px;
          gap: 0;
        }
        .variant-thumbnail .no-image-icon-halo {
          padding: 4px;
          box-shadow: none;
          border: none;
          background: transparent;
        }

        .variant-compact {
          min-height: 60px;
        }
        .variant-compact .no-image-text {
          font-size: 10px;
          padding: 2px 6px;
        }

        .variant-card {
          min-height: 140px;
        }

        .variant-brand {
          min-height: 50px;
          background: var(--shiva-white);
          border: 1px dashed rgba(203, 213, 225, 0.9);
        }
        .variant-brand .no-image-text {
          font-size: 11px;
          color: #64748b;
        }

        .variant-detail {
          min-height: 260px;
        }
        .variant-detail .no-image-icon-halo {
          padding: 16px;
        }
        .variant-detail .no-image-text {
          font-size: 13px;
          padding: 5px 14px;
        }

        .variant-banner {
          min-height: 220px;
        }
      `}</style>
    </div>
  );
}

interface SafeImageProps extends Omit<ImageProps, 'src' | 'onError'> {
  src?: string | null;
  /** Remove a uniform white photo background and deliver a transparent PNG. */
  transparentProduct?: boolean;
  fallbackVariant?: NoImageVariant;
  fallbackLabel?: string;
  fallbackIcon?: 'photo' | 'tractor';
  containerClassName?: string;
  containerStyle?: React.CSSProperties;
}

export function SafeImage({
  src,
  transparentProduct = false,
  alt,
  fallbackVariant = 'card',
  fallbackLabel,
  fallbackIcon = 'tractor',
  containerClassName = '',
  containerStyle,
  priority = false,
  fill = false,
  width,
  height,
  className = '',
  unoptimized,
  quality,
  sizes,
  style,
  ...rest
}: SafeImageProps) {
  const { t } = useLanguage();
  const [loadError, setLoadError] = useState(false);
  const cleanSrc = typeof src === 'string' ? src.trim() : null;

  useEffect(() => {
    setLoadError(false);
  }, [cleanSrc]);

  if (!cleanSrc || loadError) {
    return (
      <div
        className={`safe-image-placeholder-wrapper ${className} ${containerClassName}`}
        style={{
          position: fill ? 'absolute' : 'relative',
          inset: fill ? 0 : undefined,
          width: '100%',
          height: fill ? '100%' : undefined,
          maxWidth: fill ? undefined : width,
          aspectRatio: !fill && width && height ? `${width} / ${height}` : undefined,
          ...style,
          ...containerStyle,
        }}
      >
        <NoImagePlaceholder
          variant={fallbackVariant}
          label={fallbackLabel}
          icon={fallbackIcon}
        />
      </div>
    );
  }

  const isRemote = cleanSrc.startsWith('http://') || cleanSrc.startsWith('https://');
  const imageSrc = transparentProduct
    ? getTransparentProductImageUrl(cleanSrc, {
      forceBackgroundRemoval: true,
      width:
        typeof width === 'number'
          ? width
          : typeof width === 'string'
            ? Number.parseInt(width, 10) || (fill ? 640 : 512)
            : fill
              ? 640
              : 512,
    }) || cleanSrc
    : cleanSrc;
  const canOptimizeRemote = isAllowedImageUrl(cleanSrc);
  const isLocalPhoto = /^\/images\/.*\.(?:avif|jpe?g|png|webp)(?:[?#]|$)/i.test(cleanSrc);

  return (
    <Image
      src={imageSrc}
      alt={alt ?? t('gallery.showcase.default_machinery')}
      fill={fill}
      width={!fill ? width : undefined}
      height={!fill ? height : undefined}
      sizes={sizes}
      quality={quality ?? (isLocalPhoto ? 92 : undefined)}
      priority={priority}
      unoptimized={unoptimized ?? (isRemote && !canOptimizeRemote)}
      className={className}
      style={style}
      onError={() => setLoadError(true)}
      {...rest}
    />
  );
}

