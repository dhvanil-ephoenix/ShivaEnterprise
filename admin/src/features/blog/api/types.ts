export type BlogContentEntry = {
  title: string;
  body: string;
};
export type BlogSubpage = { html: string; paperSize: 'compact' | 'standard' | 'wide' };

export type BlogCard = {
  id: string;
  eyebrow: string | null;
  topic: string | null;
  title: string;
  summary: string;
  coverImageKey: string | null;
  coverImageUrl: string | null;
  displayDate: string | null;
  publishedAt: string | null;
  readingMinutes: number | null;
  readTime: number;
  sections: BlogContentEntry[];
  subpage?: BlogSubpage | null;
};

export type BlogCardInput = {
  id?: string;
  eyebrow: string | null;
  topic?: string | null;
  title: string;
  summary: string;
  coverImageKey: string | null;
  date: string | null;
  readingMinutes: number | null;
  sections: BlogContentEntry[];
  subpage?: BlogSubpage | null;
};

export type EditionSection = 'featured' | 'news';
export const blogTabs = { blog: 'Blog', featured: 'Featured Articles', news: 'Latest News' } as const;
export type EditionFields = Pick<BlogCardInput, 'title' | 'summary' | 'eyebrow' | 'date' | 'readingMinutes' | 'coverImageKey'>;
export type EditionMedia = EditionFields & { image: string | null };
export type EditionEntry = {
  id: string;
  edition: {
    main: EditionMedia;
    detail: EditionMedia;
    category: string | null;
    publisher: string | null;
    sourceUrl: string | null;
    sections: BlogContentEntry[];
    subpage?: BlogSubpage | null;
  };
};

export type EditionInput = Omit<EditionEntry['edition'], 'main' | 'detail'> & {
  id?: string;
  section: EditionSection;
  main: EditionFields;
  detail: EditionFields;
};

export type JournalSettings = {
  updatedAt: string;
  featuredTitle: string;
  featuredDescription: string;
  latestNewsTitle: string;
  latestNewsDescription: string;
};

export const editionSettings = {
  featured: { title: 'featuredTitle', description: 'featuredDescription' },
  news: { title: 'latestNewsTitle', description: 'latestNewsDescription' },
} as const;
