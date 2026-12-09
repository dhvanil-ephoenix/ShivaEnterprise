export const editionSections = ['featured', 'latest', 'news'] as const;
export type EditionSection = (typeof editionSections)[number];
export const blogPaperSizes = ['compact', 'standard', 'wide'] as const;
export type BlogSubpage = { html: string; paperSize: (typeof blogPaperSizes)[number] };

export type EditionFields = {
  title: string;
  summary: string;
  coverImageKey: string | null;
  date: string | null;
  readingMinutes: number | null;
  eyebrow: string | null;
};

export type BlogEdition = {
  main: EditionFields;
  detail: EditionFields;
  category: string | null;
  publisher: string | null;
  sourceUrl: string | null;
  sections: { title: string; body: string }[];
  subpage?: BlogSubpage | null;
};

// The JSON column holds the independently edited document for each placement.
export function readBlogArticleContent(value: unknown) {
  return (value ?? {}) as Partial<Record<EditionSection, BlogEdition>> & { blogSubpage?: BlogSubpage };
}
