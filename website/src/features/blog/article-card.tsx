'use client';

import Link from 'next/link';
import { useId, useRef, useState } from 'react';
import { IconArrowUpRight, IconClock, IconX } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { BlogImage } from './blog-image';
import { blogPostPath, formatReleaseDate, type BlogCardPost, type JournalSection } from './posts';
import styles from './blog.module.css';

export function ReadTime({ minutes }: { minutes: number }) {
  const { t } = useLanguage();
  return <span className={styles.readTime}><IconClock size={15} aria-hidden />{t('blog.minutes', { count: minutes })}</span>;
}

export function ArticleCard({ post, heading = 'h3', section, topic }: { post: BlogCardPost; heading?: 'h2' | 'h3'; section?: JournalSection; topic?: string }) {
  const { t, locale } = useLanguage();
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();
  const Heading = heading;
  const date = post.release?.date ?? post.publishedOn;
  const articleHref = blogPostPath(post, section);
  const label = topic || post.eyebrow || t('blog.kind.' + post.kind);

  function openDescription() {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      setDescriptionOpen(true);
    }
  }

  return (
    <article className={styles.card}>
      <Link href={articleHref} prefetch={false} className={styles.cardPhotoLink} aria-label={post.title}>
        <div className={styles.cardPhoto}>
          <BlogImage post={post} sizes="(max-width: 599px) 94vw, (max-width: 959px) 46vw, 30vw" />
          <span className={`type-eyebrow ${styles.cardCategory}`}>{label}</span>
        </div>
      </Link>
      <div className={styles.cardBody}>
        <Heading className={styles.cardTitle} lang="en"><Link href={articleHref} prefetch={false}>{post.title}</Link></Heading>
        <div className={styles.cardSummaryWrap}>
          <p className="type-compact-description" lang="en">{post.summary}</p>
          <button type="button" className={styles.summaryMore} onClick={openDescription} aria-label={`Read full description for ${post.title}`}>…</button>
        </div>
        <div className={styles.cardFooter}>
          {date && post.readingMinutes == null ? <time dateTime={date}>{formatReleaseDate(date, locale)}</time> : <ReadTime minutes={post.readMinutes} />}
          <Link href={articleHref} prefetch={false} className={styles.cardArrow} aria-label={`Read ${post.title}`}><IconArrowUpRight size={18} aria-hidden /></Link>
        </div>
      </div>
      <dialog ref={dialogRef} className={styles.descriptionDialog} aria-labelledby={dialogTitleId}
        onClose={() => setDescriptionOpen(false)}>
        {descriptionOpen && <div className={styles.dialogContent}>
          <div className={styles.dialogHeader}>
            <div><p className="type-eyebrow">{label}</p><h2 id={dialogTitleId}>{post.title}</h2></div>
            <button type="button" className={styles.dialogClose} onClick={() => dialogRef.current?.close()} aria-label="Close description"><IconX size={20} /></button>
          </div>
          <p className={styles.dialogDescription} lang="en">{post.summary}</p>
          <Link href={articleHref} prefetch={false} className={styles.dialogLink}>Read article <IconArrowUpRight size={17} aria-hidden /></Link>
        </div>}
      </dialog>
    </article>
  );
}
