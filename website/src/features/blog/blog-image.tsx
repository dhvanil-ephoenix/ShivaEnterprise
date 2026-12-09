'use client';

import Image from 'next/image';
import { useLanguage } from '@/context/language-context';
import type { BlogPost } from './posts';
import styles from './blog.module.css';

export function BlogImage({ post, sizes, alt = '', preload = false }: {
  post: Pick<BlogPost, 'image' | 'imagePosition'>;
  sizes: string;
  alt?: string;
  preload?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <span className={styles.imageFrame}>
      {post.image ? (
        <Image fill src={post.image} alt={alt} sizes={sizes} preload={preload} style={{ objectFit: 'cover', objectPosition: post.imagePosition }} />
      ) : (
        <span className={styles.imageSticker}>{t('blog.noImage')}</span>
      )}
    </span>
  );
}
