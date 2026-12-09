'use client';

import Link from 'next/link';
import { IconArrowUpRight } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { blogPostPath, blogReadMinutes, formatReleaseDate, type BlogPost, type JournalSection } from './posts';
import { ReadTime } from './article-card';
import styles from './blog-reading.module.css';

export type RelatedBlogPost = { post: BlogPost; section?: JournalSection };

export function BlogReadingPage({ post, relatedPosts = [] }: { post: BlogPost; relatedPosts?: readonly RelatedBlogPost[] }) {
  const { locale } = useLanguage();
  const date = post.articleDate === undefined ? post.publishedOn ?? post.release?.date : post.articleDate;
  const paper = post.subpage?.paperSize ?? 'standard';

  return (
    <div className={styles.page}>
      <div className={styles.readingLayout} data-paper={paper}>
        <article className={styles.paper} aria-labelledby="article-title">
          <header className={styles.header}>
            {post.eyebrow && <p className={`type-eyebrow ${styles.eyebrow}`}>{post.eyebrow}</p>}
            <h1 id="article-title">{post.title}</h1>
            <div className={styles.meta}>
              {post.release?.publisher && <span>{post.release.publisher}</span>}
              {date && post.readingMinutes == null
                ? <time dateTime={date}>{formatReleaseDate(date, locale)}</time>
                : <ReadTime minutes={blogReadMinutes(post, 'subpage')} />}
            </div>
            {post.summary && <p className={styles.summary}>{post.summary}</p>}
          </header>

          {post.subpage
            ? <div className={styles.prose} dangerouslySetInnerHTML={{ __html: post.subpage.html }} />
            : post.sections.length > 0 && <div className={styles.prose}>
              {post.sections.map(({ id, title, body }) => (
                <section key={id} id={id} className={styles.legacySection}>
                  <h2>{title}</h2>
                  <p>{body}</p>
                </section>
              ))}
            </div>}
        </article>

        {relatedPosts.length > 0 && <aside className={styles.sidebar} aria-label="More blog articles">
          <div className={styles.sidebarHeader}>
            <p className={`type-eyebrow ${styles.sidebarKicker}`}>Continue reading</p>
            <h2 className={styles.sidebarTitle}>More blogs</h2>
          </div>
          <div className={styles.relatedList}>
            {relatedPosts.map(({ post: related, section }) => {
              const relatedDate = related.release?.date ?? related.publishedOn;
              const href = blogPostPath(related, section);
              return <Link key={`${section ?? 'blog'}-${related.slug}`} href={href} prefetch={false} className={styles.relatedItem}>
                <span className={styles.relatedImage} aria-hidden>
                  {related.image ? <img src={related.image} alt='' /> : <span>{related.title.slice(0, 1)}</span>}
                </span>
                <span className={styles.relatedCopy}>
                  {related.eyebrow && <span className={styles.relatedEyebrow}>{related.eyebrow}</span>}
                  <span className={styles.relatedTitle}>{related.title}</span>
                  {relatedDate && <time dateTime={relatedDate} className={styles.relatedMeta}>{formatReleaseDate(relatedDate, locale)}</time>}
                </span>
                <span className={styles.relatedArrow} aria-hidden><IconArrowUpRight size={16} stroke={2.2} /></span>
              </Link>;
            })}
          </div>
        </aside>}
      </div>
    </div>
  );
}
