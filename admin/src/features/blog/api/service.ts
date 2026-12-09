import { gql } from 'graphql-request';
import { graphqlClient } from '@/lib/graphql-client';
import type { BlogCard, BlogCardInput, EditionEntry, EditionInput, EditionSection, JournalSettings } from './types';

const CARD_FIELDS = `
  id eyebrow topic title summary coverImageKey coverImageUrl displayDate publishedAt readingMinutes readTime
  sections { title body } subpage { html paperSize }
`;

const BLOG_CARDS = gql`
  query BlogCards {
    blogCards { ${CARD_FIELDS} }
  }
`;

const SAVE_BLOG_CARD = gql`
  mutation SaveBlogCard($input: BlogCardInput!) {
    saveBlogCard(input: $input) { ${CARD_FIELDS} }
  }
`;

export async function getBlogCards(): Promise<BlogCard[]> {
  const { blogCards } = await graphqlClient.request<{ blogCards: BlogCard[] }>(BLOG_CARDS);
  return blogCards;
}

export async function saveBlogCard(input: BlogCardInput): Promise<BlogCard> {
  const result = await graphqlClient.request<{ saveBlogCard: BlogCard }>(SAVE_BLOG_CARD, { input });
  return result.saveBlogCard;
}

const EDITION_MEDIA_FIELDS = 'title summary eyebrow date readingMinutes coverImageKey image';
const EDITION_QUERY = gql`
  query BlogEdition($section: String!) {
    blogCards(section: $section) {
      id edition(section: $section) {
        main { ${EDITION_MEDIA_FIELDS} }
        detail { ${EDITION_MEDIA_FIELDS} }
        category publisher sourceUrl sections { title body } subpage { html paperSize }
      }
    }
    blogPageSettings { updatedAt featuredTitle featuredDescription latestNewsTitle latestNewsDescription }
  }
`;

export function getBlogEdition(section: EditionSection) {
  return graphqlClient.request<{
    blogCards: EditionEntry[];
    blogPageSettings: JournalSettings;
  }>(EDITION_QUERY, { section });
}

export function saveBlogEdition(input: EditionInput) {
  return graphqlClient.request<{ saveBlogEdition: string }>(gql`
    mutation SaveBlogEdition($input: BlogEditionInput!) { saveBlogEdition(input: $input) }
  `, { input });
}

export function saveJournalSettings(input: Partial<Omit<JournalSettings, 'updatedAt'>> & { expectedUpdatedAt: string }) {
  return graphqlClient.request(gql`
    mutation SaveJournalSettings($input: BlogPageSettingsInput!) { saveBlogPageSettings(input: $input) { updatedAt } }
  `, { input });
}

export function deleteBlogEntry(section: 'blog' | EditionSection, id: string) {
  return graphqlClient.request<{ deleteBlogEntry: boolean }>(gql`
    mutation DeleteBlogEntry($section: String!, $id: String!) { deleteBlogEntry(section: $section, id: $id) }
  `, { section, id });
}

export function reorderBlogEntries(section: 'blog' | EditionSection, expectedIds: string[], ids: string[]) {
  return graphqlClient.request<{ reorderBlogEntries: boolean }>(gql`
    mutation ReorderBlogEntries($section: String!, $expectedIds: [String!]!, $ids: [String!]!) {
      reorderBlogEntries(section: $section, expectedIds: $expectedIds, ids: $ids)
    }
  `, { section, expectedIds, ids });
}
