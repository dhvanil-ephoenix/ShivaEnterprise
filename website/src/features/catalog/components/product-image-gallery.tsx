'use client';

import { useRef, useState } from 'react';
import {
  IconArrowUpRight,
  IconChevronLeft,
  IconChevronRight,
  IconX,
} from '@tabler/icons-react';
import type { ProductImage } from '@/types/machinery';
import { useLanguage } from '@/context/language-context';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import styles from './product-image-gallery.module.css';

export function ProductImageGallery({
  images,
  title,
}: {
  images: ProductImage[];
  title: string;
}) {
  const { t } = useLanguage();
  const [active, setActive] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const sortedImages = [...images].sort((a, b) => a.sortOrder - b.sortOrder);
  const image = sortedImages[active];

  const move = (direction: number) =>
    setActive(
      (index) =>
        (index + direction + sortedImages.length) % sortedImages.length,
    );
  const controls = (
    <div className={styles.galleryControls}>
      <button
        type="button"
        onClick={() => move(-1)}
        aria-label={t('productDetail.gallery.previous_image')}
      >
        <IconChevronLeft size={19} />
      </button>
      <span aria-live="polite">
        {String(active + 1).padStart(2, '0')} <i>/</i>{' '}
        {String(sortedImages.length).padStart(2, '0')}
      </span>
      <button
        type="button"
        onClick={() => move(1)}
        aria-label={t('productDetail.gallery.next_image')}
      >
        <IconChevronRight size={19} />
      </button>
    </div>
  );

  return (
    <div className={styles.gallery}>
      <div className={styles.imageStage}>
        <span className={styles.galleryLabel}>
          {t('productDetail.gallery.product_gallery')}
        </span>
        {image && (
          <button
            type="button"
            className={styles.expandButton}
            onClick={() => dialog.current?.showModal()}
            aria-label={t('productDetail.gallery.enlarge_image')}
          >
            <IconArrowUpRight size={20} />
          </button>
        )}
        <div className={styles.mainImage}>
          <SafeImage
            key={image?.url || 'empty'}
            src={image?.url}
            transparentProduct
            alt={
              image
                ? `${title} — ${t('productDetail.gallery.image')} ${active + 1}`
                : title
            }
            fill
            priority
            sizes="(max-width: 900px) 100vw, 55vw"
            className="object-contain"
            fallbackVariant="detail"
          />
        </div>
        <div className={styles.stageFooter}>
          <span>{title}</span>
          {sortedImages.length > 1 ? (
            controls
          ) : (
            <span>
              {image
                ? '01 / 01'
                : t('productDetail.gallery.image_not_available')}
            </span>
          )}
        </div>
      </div>
      {sortedImages.length > 1 && (
        <div
          className={styles.thumbnails}
          aria-label={t('productDetail.gallery.choose_image')}
        >
          {sortedImages.map((item, index) => (
            <button
              type="button"
              className={`${styles.thumbnail} ${index === active ? styles.activeThumbnail : ''}`}
              key={item.id}
              onClick={() => setActive(index)}
              aria-pressed={index === active}
              aria-label={`${t('productDetail.gallery.show_image')} ${index + 1}`}
            >
              <SafeImage
                key={item.url}
                src={item.url}
                transparentProduct
                alt=""
                fill
                sizes="88px"
                className="object-contain"
                fallbackVariant="thumbnail"
              />
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        className={styles.lightbox}
        aria-label={`${title} ${t('productDetail.gallery.image_viewer')}`}
        data-lenis-prevent
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(event) => {
          if (
            sortedImages.length > 1 &&
            ['ArrowLeft', 'ArrowRight'].includes(event.key)
          ) {
            event.preventDefault();
            move(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}
      >
        <div className={styles.lightboxHeader}>
          <strong>{title}</strong>
          <button
            type="button"
            autoFocus
            onClick={() => dialog.current?.close()}
            aria-label={t('productDetail.gallery.close_viewer')}
          >
            <IconX size={23} />
          </button>
        </div>
        <div className={styles.lightboxImage}>
          <SafeImage
            key={image?.url || 'empty'}
            src={image?.url}
            transparentProduct
            alt={`${title} — ${active + 1}`}
            fill
            sizes="90vw"
            className="object-contain"
            fallbackVariant="detail"
          />
        </div>
        {sortedImages.length > 1 && controls}
      </dialog>
    </div>
  );
}
