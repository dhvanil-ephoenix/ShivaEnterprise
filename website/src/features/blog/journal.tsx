'use client';

import { useId, useRef, useState } from 'react';
import Link from 'next/link';
import { IconArrowUpRight, IconSearch } from '@tabler/icons-react';
import { translate } from '@/lib/i18n';
import { useLanguage } from '@/context/language-context';
import { ArticleCard } from './article-card';
import { BlogImage } from './blog-image';
import cardStyles from './blog.module.css';
import { PageBreadcrumb } from '@/shared/components/common/page-breadcrumb';
import { useLiveContent } from '@/shared/hooks/use-live-content';
import { blogPostPath, formatReleaseDate } from './posts';
import type { BlogCardPost } from './posts';
import type { BlogIndexContent } from './public-content';
import { useJournalMotion } from './use-journal-motion';
import s from './journal.module.css';

function sectionText(value: string | undefined, key: string, t: ReturnType<typeof useLanguage>['t']) {
  return value && value !== translate('en', key) ? value : t(key);
}

function SectionHead({ id, title, lead, animate }: { id: string; title: string; lead?: string; animate?: boolean }) {
  return (
    <header className={s.sectionHead}>
      <h2 id={id} tabIndex={-1} data-focus-on-anchor data-settle={animate || undefined}>{title}</h2>
      {lead && <p data-settle={animate || undefined}>{lead}</p>}
    </header>
  );
}

function FeaturedArticles({ posts, title, lead, topicNames }: { posts: BlogCardPost[]; title: string; lead: string; topicNames: Map<string, string> }) {
  const { t } = useLanguage();
  const panelId = useId();
  const [selection, setSelection] = useState<{ slug: string; previous: string } | null>(null);
  const activeIndex = Math.max(0, posts.findIndex(post => post.slug === selection?.slug));
  const post = posts[activeIndex];
  const previousIndex = posts.findIndex(item => item.slug === selection?.previous);
  const previous = selection?.slug === post?.slug && previousIndex !== activeIndex ? posts[previousIndex] : undefined;
  if (!post) return null;
  const topic = post.topics[0];
  const category = topic ? topicNames.get(topic) || topic.replaceAll('-', ' ') : t('blog.kind.' + post.kind);
  const shots = previous ? [previous, post] : [post];
  return (
    <section className={s.gallery} aria-labelledby="featured-articles">
      <div className="site-container">
        <SectionHead id="featured-articles" title={title || t('blog.featured')} lead={lead || t('blog.edition.galleryLead')} />
        <article id={panelId} className={s.spotlight} data-featured-frame>
          <div className={s.screen} aria-hidden="true">
            <div className={s.lens} data-featured-visual>
              {shots.map(shot => (
                <div key={shot.slug} className={s.shot} data-enter={previous && shot === post ? (activeIndex > previousIndex ? 'next' : 'back') : undefined}>
                  <BlogImage post={shot} sizes="(max-width: 1500px) 94vw, 1400px" />
                </div>
              ))}
            </div>
          </div>
          <div key={post.slug} className={s.spotlightCopy} data-enter={previous ? '' : undefined}>
            <span className={s.spotlightTopic}>{category}</span>
            <h3 lang="en" id={panelId + '-title'}>{post.title}</h3>
            {post.summary && <p className={s.clamp} lang="en">{post.summary}</p>}
            <Link href={blogPostPath(post, 'featured')} prefetch={false} className={s.readStory}
              aria-labelledby={panelId + '-read ' + panelId + '-title'}>
              <span id={panelId + '-read'}>{t('blog.read')}</span><IconArrowUpRight size={17} aria-hidden />
            </Link>
          </div>
        </article>
        {posts.length > 1 && (
          <div className={s.storyRail} role="group" aria-labelledby="featured-articles">
            {posts.map(item => (
              <button key={item.slug} className={s.storyChoice} type="button" aria-pressed={item.slug === post.slug}
                aria-controls={panelId} onClick={() => {
                  if (item.slug !== post.slug) setSelection({ slug: item.slug, previous: post.slug });
                }}>
                <span className={s.storyThumb} aria-hidden="true"><BlogImage post={item} sizes="64px" /></span>
                <span lang="en">{item.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function LatestNews({ posts, title, lead, questions }: { posts: BlogCardPost[]; title: string; lead: string; questions: { id: string; question: string; answer: string }[] }) {
  const { t, locale } = useLanguage();
  const questionsGroup = useId();
  return (
    <section className={s.profiles} aria-labelledby="latest-news">
      <SectionHead id="latest-news" title={title || t('blog.edition.newsTitle')} lead={lead || t('blog.edition.newsLead')} animate />
      <ol className={s.profileList} data-profiles>
        {posts.map(post => post.release && (
          <li key={post.slug} data-profile className={s.profile}>
            <div data-portrait className={s.portrait}>
              <BlogImage post={post} sizes="(max-width: 760px) 33vw, (max-width: 980px) 46vw, 450px" />
            </div>
            <div className={s.profileText} data-profile-text>
              <div className={s.newsMeta}><time dateTime={post.release.date}>{formatReleaseDate(post.release.date, locale)}</time><span>{post.release.publisher}</span></div>
              <h3 lang="en"><Link href={blogPostPath(post, 'news')} prefetch={false}>{post.title}<IconArrowUpRight size={20} aria-hidden /></Link></h3>
              <p className={s.clamp} lang="en">{post.summary}</p>
            </div>
          </li>
        ))}
      </ol>
      {questions.length > 0 && <section className={s.questions} aria-labelledby="reader-questions">
        <h3 id="reader-questions">Questions from readers</h3>
        <div className={s.questionGrid}>
          {questions.map(item => <details key={item.id} name={questionsGroup}>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>)}
        </div>
      </section>}
    </section>
  );
}

function BlogLibrary({ posts, settings, topicNames }: {
  posts: BlogCardPost[];
  settings: BlogIndexContent['settings'];
  topicNames: Map<string, string>;
}) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const matches = search ? posts.filter(post => `${post.title} ${post.summary}`.toLowerCase().includes(search)) : posts;
  return (
    <section className={s.librarySection} aria-labelledby="journal-title">
      <div className="site-container">
        <header className={s.libraryHeader}>
          <div className={cardStyles.introMotion}>
            <p className="shiva-eyebrow">{sectionText(settings?.eyebrow, 'blog.title', t)}</p>
            <h1 id="journal-title">{sectionText(settings?.headline, 'blog.nav', t)}</h1>
            <p className="type-description">{sectionText(settings?.intro, 'blog.intro', t)}</p>
          </div>
          <label className={s.searchBox}>
            <IconSearch size={20} aria-hidden />
            <input type="search" aria-label={t('blog.searchArticles')} placeholder={t('blog.searchArticles')}
              value={query} onChange={event => setQuery(event.target.value)} />
          </label>
        </header>
        <div className={cardStyles.cards}>
          {matches.map(post => <ArticleCard key={post.slug} post={post} heading="h2" topic={topicNames.get(post.topics[0]) ?? post.topics[0]} />)}
        </div>
        <div role="status" className={matches.length ? 'sr-only' : s.empty}>
          {matches.length ? t('blog.resultCount', { count: matches.length }) : t('blog.noArticles')}
        </div>
      </div>
    </section>
  );
}

export function BlogIndex({ content: initial }: { content: BlogIndexContent }) {
  const { t, locale } = useLanguage();
  const content = useLiveContent('/api/blog', initial);
  const page = useRef<HTMLDivElement>(null);
  useJournalMotion(page, locale, content);
  const settings = content.settings;
  const { featured: gallery, news: latestNews } = content.journalCards;
  const topicNames = new Map(content.topics.map(topic => [topic.slug, topic.name]));
  const showFeatured = (settings?.showFeatured ?? true) && gallery.length > 0;
  return (
    <div ref={page} className={s.journal}>
      <PageBreadcrumb items={[{ label: t('blog.nav') }]} />
      {settings?.showTopicIndex === false && <h1 className="sr-only">{sectionText(settings.headline, 'blog.nav', t)}</h1>}
      {(settings?.showTopicIndex ?? true) && <BlogLibrary posts={content.articles} settings={settings} topicNames={topicNames} />}

      {showFeatured && <FeaturedArticles posts={gallery} title={sectionText(settings?.featuredTitle, 'blog.featured', t)} lead={sectionText(settings?.featuredDescription, 'blog.edition.galleryLead', t)} topicNames={topicNames} />}

      {(settings?.showLatestNews ?? true) && latestNews.length > 0 && <LatestNews posts={latestNews} title={sectionText(settings?.latestNewsTitle, 'blog.edition.newsTitle', t)} lead={sectionText(settings?.latestNewsDescription, 'blog.edition.newsLead', t)} questions={settings?.newsQuestions ?? []} />}
    </div>
  );
}
