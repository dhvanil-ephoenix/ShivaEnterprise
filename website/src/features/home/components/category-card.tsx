'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { type Slot } from '../lib/category-stack';
import { CatalogCardFace } from '@/features/catalog/components/catalog-card-caption';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import { useLanguage } from '@/context/language-context';
import { useCatalog } from '@/context/catalog-context';
import { categoryPath, getCategoryProducts } from '@/lib/catalog-navigation';
import { GROUP_LABEL, type CategoryItem } from '@/config/categories';
import styles from './category-card.module.css';
import catalogCard from '@/features/catalog/components/catalog-cards.module.css';

const SLIDE_EASE = [0.22, 1, 0.36, 1] as const;
const pad = (n: number) => String(n).padStart(2, '0');

export function CategoryCard({
  item,
  index,
  slot,
  offset,
  isMd,
  reduceMotion,
  imgUrl,
}: {
  item: CategoryItem;
  index: number;
  slot: Slot;
  offset: number;
  isMd: boolean;
  reduceMotion: boolean;
  imgUrl?: string | null;
}) {
  const { t } = useLanguage();
  const catalog = useCatalog();
  const group = GROUP_LABEL[item.group];
  const groupLabel = group?.labelKey ? t(group.labelKey) : 'Equipment';
  const title = item.name;
  const sub = groupLabel;
  const viewText = t('home.categories.view');

  const category = catalog.categories.find((entry) => entry.slug === item.slug);
  const description = category
    ? getCategoryProducts(catalog, category.id).find((product) => product.descriptionIntro?.trim())?.descriptionIntro?.trim()
    : null;

  const face = (
    <motion.div className={`${catalogCard.collectionCard} h-full`}>
      <CatalogCardFace
        title={title}
        label={groupLabel}
        tags={[sub]}
        description={description}
        media={
          <div className={`${catalogCard.media} ${styles.stackMedia}`}>
            <SafeImage
              src={imgUrl}
              transparentProduct
              alt={title}
              fill
              sizes="(min-width: 1024px) 22vw, (max-width: 480px) 84vw, 350px"
              className="object-contain"
              fallbackVariant="card"
            />
            <span className={catalogCard.cardIndex} aria-hidden="true">#{pad(index + 1)}</span>
          </div>
        }
      />
      {/* Cover the surface and its open corner with one interactive target. */}
      {offset === 0 ? (
        <Link
          href={categoryPath(item.slug)}
          prefetch={false}
          aria-label={`${title} - ${viewText}`}
          className="absolute inset-0 z-20 rounded-[24px] outline-none focus-visible:ring-4 focus-visible:ring-[var(--shiva-gold)]"
        />
      ) : null}
    </motion.div>
  );

  return (
    <motion.div
      key={item.slug}
      className={`${styles.stackCard} absolute left-0 top-0 h-full`}
      initial={false}
      animate={{
        x: slot.x,
        scale: slot.scale,
        rotateY: slot.rotateY,
        z: slot.depth,
        opacity: slot.hidden ? 0 : 1,
        filter: `brightness(${1 - slot.dim * 0.28})`,
      }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : isMd
            ? { type: 'spring', stiffness: 135, damping: 24, mass: 0.8 }
            : { type: 'tween', duration: 0.62, ease: SLIDE_EASE }
      }
      style={{
        zIndex: slot.z,
        pointerEvents: slot.hidden ? 'none' : 'auto',
      }}
      aria-hidden={slot.hidden || undefined}
    >
      {face}
    </motion.div>
  );
}
