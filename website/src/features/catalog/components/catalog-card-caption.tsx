import type { ReactNode } from 'react';
import { IconArrowUpRight } from '@tabler/icons-react';
import home from '@/features/home/components/category-card.module.css';
import styles from './catalog-cards.module.css';

export function CatalogCardFace({ media, title, label, tags, description }: {
  media: ReactNode;
  title: string;
  label: string;
  tags: readonly string[];
  description?: string | null;
}) {
  return (
    <>
      <div className={`${home.surface} ${styles.surface}`}>
        {media}
        <div className={`${home.details} ${styles.details}`}>
          <p className={`shiva-eyebrow ${home.cardEyebrow}`}>{label}</p>
          <h3>{title}</h3>
          <div className={styles.tags}>{tags.map(tag => <span className={home.tag} key={tag}>{tag}</span>)}</div>
          {description && <p className={`${home.description} type-compact-description`}>{description}</p>}
        </div>
      </div>
      <span className={styles.arrow} aria-hidden="true"><IconArrowUpRight size={20} /></span>
    </>
  );
}
