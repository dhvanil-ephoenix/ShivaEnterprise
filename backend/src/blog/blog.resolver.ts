import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Query as HttpQuery,
  UseGuards,
} from '@nestjs/common';
import {
  Args,
  Field,
  GraphQLISODateTime,
  InputType,
  Int,
  Mutation,
  ObjectType,
  PartialType,
  Query,
  Resolver,
  ResolveField,
  Parent,
  registerEnumType,
} from '@nestjs/graphql';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsIn,
  IsUUID,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BlogArticleStatus, BlogArticleType, type Blog } from '../generated/prisma/client.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard, type RequestUser } from '../auth/jwt-auth.guard.js';
import { RequireOrgGuard } from '../auth/require-org.guard.js';
import { resolvePublicOrganizationSlug } from '../organization/public-organization.js';
import { StorageService } from '../storage/storage.service.js';
import { CatalogCacheInvalidationService } from '../catalog/catalog-cache-invalidation.service.js';
import { BlogService, isBlogImageKey, readBlogSections, sectionFields, type BlogSectionName } from './blog.service.js';
import { blogPaperSizes, editionSections, readBlogArticleContent, type BlogSubpage, type EditionSection, type EditionFields } from './blog-editions.js';

registerEnumType(BlogArticleType, { name: 'BlogArticleType' });
registerEnumType(BlogArticleStatus, { name: 'BlogArticleStatus' });

@ObjectType()
class BlogArticleSectionModel {
  @Field() id!: string;
  @Field() title!: string;
  @Field() body!: string;
  @Field(() => Int) sortOrder!: number;
}

@ObjectType('BlogSubpage')
@InputType('BlogSubpageInput')
class BlogSubpageFields implements BlogSubpage {
  @Field() @IsString() @MaxLength(60000) html!: string;
  @Field(() => String) @IsIn(blogPaperSizes) paperSize!: BlogSubpage['paperSize'];
}

@ObjectType()
class BlogTopicModel {
  @Field() id!: string;
  @Field() name!: string;
  @Field() slug!: string;
  @Field() description!: string;
  @Field(() => String, { nullable: true }) imageKey!: string | null;
  @Field(() => String, { nullable: true }) imageUrl!: string | null;
  @Field(() => Int) sortOrder!: number;
  @Field() isActive!: boolean;
}

@ObjectType()
class BlogArticleModel {
  @Field() id!: string;
  @Field(() => BlogArticleType) type!: BlogArticleType;
  @Field(() => BlogArticleStatus) status!: BlogArticleStatus;
  @Field() title!: string;
  @Field() slug!: string;
  @Field(() => Int) sortOrder!: number;
  @Field() summary!: string;
  @Field(() => String, { nullable: true }) eyebrow!: string | null;
  @Field(() => GraphQLISODateTime, { nullable: true }) displayDate!: Date | null;
  @Field(() => Int, { nullable: true }) readingMinutes!: number | null;
  @Field(() => String, { nullable: true }) coverImageKey!: string | null;
  @Field(() => String, { nullable: true }) coverImageUrl!: string | null;
  @Field() coverImageAlt!: string;
  @Field() imagePosition!: string;
  @Field(() => GraphQLISODateTime, { nullable: true }) publishedAt!: Date | null;
  @Field(() => String, { nullable: true }) sourcePublisher!: string | null;
  @Field(() => String, { nullable: true }) sourceUrl!: string | null;
  @Field(() => GraphQLISODateTime, { nullable: true }) sourceDate!: Date | null;
  @Field(() => String, { nullable: true }) seoTitle!: string | null;
  @Field(() => String, { nullable: true }) seoDescription!: string | null;
  @Field(() => [BlogArticleSectionModel]) sections!: BlogArticleSectionModel[];
  @Field(() => [BlogTopicModel]) topics!: BlogTopicModel[];
  @Field(() => String, { nullable: true }) topic!: string | null;
  @Field(() => Int) readTime!: number;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@ObjectType('BlogNewsQuestion')
@InputType('BlogNewsQuestionInput')
class BlogNewsQuestion {
  @Field() @IsUUID() id!: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(300) question!: string;
  @Field() @IsString() @IsNotEmpty() answer!: string;
}

@ObjectType()
class BlogPageSettingsModel {
  @Field() id!: string;
  @Field() eyebrow!: string;
  @Field() headline!: string;
  @Field() intro!: string;
  @Field() featuredButtonLabel!: string;
  @Field() featuredTitle!: string;
  @Field() featuredDescription!: string;
  @Field() spotlightTitle!: string;
  @Field() spotlightModel!: string;
  @Field(() => String, { nullable: true }) spotlightArticleId!: string | null;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
  @Field(() => [BlogNewsQuestion]) newsQuestions!: BlogNewsQuestion[];
  @Field(() => [String]) blogArticleIds!: string[];
  @Field(() => [String]) latestBlogArticleIds!: string[];
  @Field(() => [String]) latestNewsArticleIds!: string[];
  @Field(() => [String]) featuredArticleIds!: string[];
  @Field() latestBlogsTitle!: string;
  @Field() latestNewsTitle!: string;
  @Field() latestNewsDescription!: string;
  @Field(() => Int) latestBlogCount!: number;
  @Field(() => Int) latestNewsCount!: number;
  @Field() showTopicIndex!: boolean;
  @Field() showSpotlight!: boolean;
  @Field() showFeatured!: boolean;
  @Field() showLatestBlogs!: boolean;
  @Field() showLatestNews!: boolean;
}

@InputType()
class BlogArticleSectionInput {
  @Field() @IsString() @IsNotEmpty() @MaxLength(180) title!: string;
  @Field() @IsString() @IsNotEmpty() body!: string;
}

@ObjectType()
@InputType('BlogEditionFieldsInput')
class BlogEditionFields {
  @Field() @IsString() @IsNotEmpty() @MaxLength(180) title!: string;
  @Field() @IsString() @MaxLength(500) summary!: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() coverImageKey!: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({ strict: true }) date!: string | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) readingMinutes!: number | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(100) eyebrow!: string | null;
}

@ObjectType()
class BlogEditionMedia extends BlogEditionFields {
  @Field(() => String, { nullable: true }) image!: string | null;
}

@ObjectType()
class BlogEditionModel {
  @Field(() => BlogEditionMedia) main!: BlogEditionMedia;
  @Field(() => BlogEditionMedia) detail!: BlogEditionMedia;
  @Field(() => String, { nullable: true }) category!: string | null;
  @Field(() => String, { nullable: true }) publisher!: string | null;
  @Field(() => String, { nullable: true }) sourceUrl!: string | null;
  @Field(() => [BlogArticleSectionModel]) sections!: BlogArticleSectionModel[];
  @Field(() => BlogSubpageFields, { nullable: true }) subpage?: BlogSubpage | null;
}

@InputType()
class BlogEditionInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() id?: string;
  @Field(() => String) @IsIn(editionSections) section!: EditionSection;
  @Field(() => BlogEditionFields) @ValidateNested() @Type(() => BlogEditionFields) main!: BlogEditionFields;
  @Field(() => BlogEditionFields) @ValidateNested() @Type(() => BlogEditionFields) detail!: BlogEditionFields;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(100) category!: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(180) publisher!: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(1000) sourceUrl!: string | null;
  @Field(() => [BlogArticleSectionInput]) @IsArray() @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => BlogArticleSectionInput) sections!: BlogArticleSectionInput[];
  @Field(() => BlogSubpageFields, { nullable: true }) @IsOptional() @ValidateNested() @Type(() => BlogSubpageFields) subpage?: BlogSubpageFields | null;
}

@InputType()
class BlogCardInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() id?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(100) eyebrow?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(100) topic?: string | null;
  @Field() @IsString() @IsNotEmpty() @MaxLength(180) title!: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(500) summary!: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() coverImageKey?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({ strict: true }) date?: string | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) readingMinutes?: number | null;
  @Field(() => [BlogArticleSectionInput]) @IsArray() @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => BlogArticleSectionInput) sections!: BlogArticleSectionInput[];
  @Field(() => BlogSubpageFields, { nullable: true }) @IsOptional() @ValidateNested() @Type(() => BlogSubpageFields) subpage?: BlogSubpageFields | null;
}

@InputType()
class BlogArticleInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsIn(Object.keys(sectionFields)) placement?: BlogSectionName;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() id?: string;
  @Field(() => BlogArticleType) @IsEnum(BlogArticleType) type!: BlogArticleType;
  @Field(() => BlogArticleStatus) @IsEnum(BlogArticleStatus) status!: BlogArticleStatus;
  @Field() @IsString() @IsNotEmpty() @MaxLength(180) title!: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(180) slug?: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(500) summary!: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() coverImageKey?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) coverImageAlt?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(80) imagePosition?: string;
  @Field(() => GraphQLISODateTime, { nullable: true }) @IsOptional() publishedAt?: Date | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(180) sourcePublisher?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(1000) sourceUrl?: string | null;
  @Field(() => GraphQLISODateTime, { nullable: true }) @IsOptional() sourceDate?: Date | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(180) seoTitle?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(500) seoDescription?: string | null;
  @Field(() => [String]) @IsArray() @ArrayMaxSize(12) topicSlugs!: string[];
  @Field(() => [BlogArticleSectionInput]) @IsArray() @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => BlogArticleSectionInput) sections!: BlogArticleSectionInput[];
}

@InputType()
class BlogTopicInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() id?: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(100) name!: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(100) slug?: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(300) description!: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() imageKey?: string | null;
  @Field({ nullable: true }) @IsOptional() @IsBoolean() isActive?: boolean;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) sortOrder?: number;
}

@InputType({ isAbstract: true })
class BlogPageSettingsFields {
  @Field() @IsString() @IsNotEmpty() @MaxLength(100) eyebrow!: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(180) headline!: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(500) intro!: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(80) featuredButtonLabel!: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(120) featuredTitle!: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(300) featuredDescription!: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(120) spotlightTitle!: string;
  @Field() @IsString() @MaxLength(120) spotlightModel!: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() spotlightArticleId?: string | null;
  @Field(() => GraphQLISODateTime) expectedUpdatedAt!: Date;
  @Field(() => [BlogNewsQuestion]) @IsArray() @ValidateNested({ each: true }) @Type(() => BlogNewsQuestion) newsQuestions!: BlogNewsQuestion[];
  @Field(() => [String]) @IsArray() @IsString({ each: true }) blogArticleIds!: string[];
  @Field(() => [String]) @IsArray() @IsString({ each: true }) latestBlogArticleIds!: string[];
  @Field(() => [String]) @IsArray() @IsString({ each: true }) latestNewsArticleIds!: string[];
  @Field(() => [String]) @IsArray() @IsString({ each: true }) @ArrayMaxSize(12) featuredArticleIds!: string[];
  @Field() @IsString() @IsNotEmpty() @MaxLength(120) latestBlogsTitle!: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(120) latestNewsTitle!: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(300) latestNewsDescription!: string;
  @Field(() => Int) @IsInt() @Min(1) @Max(12) latestBlogCount!: number;
  @Field(() => Int) @IsInt() @Min(1) @Max(20) latestNewsCount!: number;
  @Field() @IsBoolean() showTopicIndex!: boolean;
  @Field() @IsBoolean() showSpotlight!: boolean;
  @Field() @IsBoolean() showFeatured!: boolean;
  @Field() @IsBoolean() showLatestBlogs!: boolean;
  @Field() @IsBoolean() showLatestNews!: boolean;
}

@InputType()
class BlogPageSettingsInput extends PartialType(BlogPageSettingsFields, { skipNullProperties: false }) {}

@InputType()
class BlogArticleFilterInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() search?: string;
  @Field(() => BlogArticleStatus, { nullable: true }) @IsOptional() @IsEnum(BlogArticleStatus) status?: BlogArticleStatus;
  @Field(() => BlogArticleType, { nullable: true }) @IsOptional() @IsEnum(BlogArticleType) type?: BlogArticleType;
}

function imageUrl(storage: StorageService, key?: string | null) {
  return isBlogImageKey(key) ? storage.getServingUrl(key) : null;
}

function slugifySection(title: string, index: number) {
  const slug = title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return slug || `section-${index + 1}`;
}

type PublicArticleSource = {
  id: string;
  organizationId: string;
  slug: string;
  previousSlugs: string[];
  type: BlogArticleType;
  title: string;
  summary: string;
  eyebrow: string | null;
  displayDate: Date | null;
  readingMinutes: number | null;
  editions: unknown;
  coverImageKey: string | null;
  coverImageAlt: string;
  imagePosition: string;
  publishedAt: Date | null;
  sourceDate: Date | null;
  sourcePublisher: string | null;
  sourceUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  sections: Blog['sections'];
  topics: string[];
  resolvedTopics?: Pick<BlogTopicModel, 'slug' | 'name'>[];
};

function topicLabel(article: Pick<PublicArticleSource, 'resolvedTopics'>, topic: string | null) {
  return article.resolvedTopics?.find(({ slug }) => slug === topic)?.name ?? topic;
}

function sectionAnchors(entries: { title: string; body: string }[]) {
  const seenSectionIds = new Set<string>();
  return entries.map((section, index) => {
    const baseId = slugifySection(section.title, index);
    let id = baseId;
    for (let suffix = 2; seenSectionIds.has(id); suffix++) id = `${baseId}-${suffix}`;
    seenSectionIds.add(id);
    return { id, title: section.title, body: section.body };
  });
}

function editionMedia(fields: EditionFields, storage: StorageService) {
  return { ...fields, image: imageUrl(storage, fields.coverImageKey) };
}

function toPublicArticle(article: PublicArticleSource, storage: StorageService) {
  const image = imageUrl(storage, article.coverImageKey);
  const content = readBlogArticleContent(article.editions);
  const editions = Object.fromEntries(editionSections.flatMap((section) => {
    const edition = content[section];
    if (!edition) return [];
    const { coverImageKey: _cardImageKey, ...main } = editionMedia(edition.main, storage);
    const { coverImageKey: _articleImageKey, ...detail } = editionMedia(edition.detail, storage);
    return [[section, { ...edition, main, detail, sections: sectionAnchors(edition.sections) }]];
  }));
  return {
    id: article.id,
    slug: article.slug,
    previousSlugs: article.previousSlugs,
    kind: article.type.toLowerCase(),
    topics: article.topics,
    title: article.title,
    summary: article.summary,
    eyebrow: article.eyebrow,
    readingMinutes: article.readingMinutes,
    image,
    imageAlt: image ? article.coverImageAlt : '',
    imagePosition: image ? article.imagePosition : 'center',
    publishedOn: (article.displayDate ?? article.publishedAt)?.toISOString().slice(0, 10),
    release: article.type === BlogArticleType.NEWS ? {
      date: article.sourceDate?.toISOString().slice(0, 10),
      publisher: article.sourcePublisher,
      url: article.sourceUrl,
    } : undefined,
    sections: sectionAnchors(readBlogSections(article.sections)),
    subpage: content.blogSubpage,
    editions,
    seoTitle: article.seoTitle,
    seoDescription: article.seoDescription,
  };
}

@Controller('api/blog')
export class BlogPublicController {
  constructor(private readonly blogService: BlogService, private readonly storage: StorageService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async getPublicBlog(@HttpQuery('org') orgSlug?: string) {
    const org = resolvePublicOrganizationSlug(orgSlug);
    if (!/^[a-z0-9-]{1,100}$/.test(org)) throw new BadRequestException('Invalid organization slug');
    const { settings, topics, articles, managedSlugs } = await this.blogService.findPublicContent(org);
    return {
      settings,
      topics: topics.map((topic) => ({
        ...topic,
        imageKey: isBlogImageKey(topic.imageKey) ? topic.imageKey : null,
        imageUrl: imageUrl(this.storage, topic.imageKey),
      })),
      articles: articles.map((article) => toPublicArticle(article, this.storage)),
      managedSlugs: managedSlugs,
    };
  }
}

@Resolver(() => BlogArticleModel)
export class BlogResolver {
  constructor(
    private readonly blogService: BlogService,
    private readonly storage: StorageService,
    private readonly cacheInvalidation: CatalogCacheInvalidationService,
  ) {}

  private async saveAndRefreshPublicContent<T>(operation: Promise<T>): Promise<T> {
    const result = await operation;
    this.cacheInvalidation.notifyFrontendContentChanged();
    return result;
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => [BlogArticleModel])
  blogCards(@CurrentUser() user: RequestUser, @Args('section', { type: () => String, nullable: true }) section?: string) {
    if (section && !editionSections.some((value) => value === section)) throw new BadRequestException('Invalid blog section');
    return this.blogService.findBlogCards(user.organizationId!, section as EditionSection | undefined);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => String)
  saveBlogEdition(@CurrentUser() user: RequestUser, @Args('input') input: BlogEditionInput) {
    return this.saveAndRefreshPublicContent(
      this.blogService.saveBlogEdition(user.organizationId!, input.section, input),
    );
  }

  @ResolveField(() => BlogArticleStatus)
  status(@Parent() article: BlogArticleModel) {
    return article.status === BlogArticleStatus.SCHEDULED && article.publishedAt && article.publishedAt <= new Date()
      ? BlogArticleStatus.PUBLISHED : article.status;
  }

  @ResolveField(() => BlogSubpageFields, { nullable: true })
  subpage(@Parent() article: PublicArticleSource) {
    return readBlogArticleContent(article.editions).blogSubpage ?? null;
  }

  @ResolveField(() => BlogEditionModel)
  edition(@Parent() article: PublicArticleSource, @Args('section') section: string) {
    if (!editionSections.some((value) => value === section)) throw new BadRequestException('Invalid blog section');
    const fields = {
      title: article.title, summary: article.summary, eyebrow: article.eyebrow,
      coverImageKey: isBlogImageKey(article.coverImageKey) ? article.coverImageKey : null,
      date: (article.displayDate ?? article.publishedAt ?? article.sourceDate)?.toISOString().slice(0, 10) ?? null,
      readingMinutes: article.readingMinutes,
    };
    const content = readBlogArticleContent(article.editions);
    const edition = content[section as EditionSection] ?? {
      main: { ...fields, ...(section === 'news' && { date: article.sourceDate?.toISOString().slice(0, 10) ?? fields.date }) },
      detail: fields, category: article.topics[0] ?? null, publisher: article.sourcePublisher,
      sourceUrl: article.sourceUrl, sections: readBlogSections(article.sections), subpage: content.blogSubpage,
    };
    return {
      ...edition, category: topicLabel(article, edition.category),
      main: editionMedia(edition.main, this.storage), detail: editionMedia(edition.detail, this.storage),
      sections: sectionAnchors(edition.sections).map((entry, sortOrder) => ({ ...entry, sortOrder })),
    };
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => BlogArticleModel)
  saveBlogCard(@CurrentUser() user: RequestUser, @Args('input') input: BlogCardInput) {
    return this.saveAndRefreshPublicContent(this.blogService.saveBlogCard(user.organizationId!, input));
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  deleteBlogEntry(@CurrentUser() user: RequestUser, @Args('section') section: string, @Args('id') id: string) {
    if (!Object.keys(sectionFields).includes(section)) throw new BadRequestException('Invalid blog section');
    return this.saveAndRefreshPublicContent(
      this.blogService.deleteBlogEntry(user.organizationId!, section as BlogSectionName, id),
    );
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  reorderBlogEntries(
    @CurrentUser() user: RequestUser,
    @Args('section') section: string,
    @Args('expectedIds', { type: () => [String] }) expectedIds: string[],
    @Args('ids', { type: () => [String] }) ids: string[],
  ) {
    if (!Object.keys(sectionFields).includes(section)) throw new BadRequestException('Invalid blog section');
    return this.saveAndRefreshPublicContent(
      this.blogService.reorderBlogEntries(user.organizationId!, section as BlogSectionName, expectedIds, ids),
    );
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => [BlogArticleModel])
  blogArticles(@CurrentUser() user: RequestUser, @Args('filter', { nullable: true }) filter?: BlogArticleFilterInput) {
    return this.blogService.findArticles(user.organizationId!, filter ?? {});
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => [BlogTopicModel])
  async blogTopics(@CurrentUser() user: RequestUser) {
    await this.blogService.ensureDefaults(user.organizationId!);
    return this.blogService.findTopics(user.organizationId!);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => BlogPageSettingsModel)
  blogPageSettings(@CurrentUser() user: RequestUser) {
    return this.blogService.findSettings(user.organizationId!);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => BlogArticleModel)
  saveBlogArticle(@CurrentUser() user: RequestUser, @Args('input') input: BlogArticleInput) {
    return this.saveAndRefreshPublicContent(this.blogService.saveArticle(user.organizationId!, input));
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  archiveBlogArticle(@CurrentUser() user: RequestUser, @Args('id') id: string) {
    return this.saveAndRefreshPublicContent(this.blogService.archiveArticle(user.organizationId!, id));
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => BlogTopicModel)
  saveBlogTopic(@CurrentUser() user: RequestUser, @Args('input') input: BlogTopicInput) {
    return this.saveAndRefreshPublicContent(this.blogService.saveTopic(user.organizationId!, input));
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  setBlogTopicActive(@CurrentUser() user: RequestUser, @Args('id') id: string, @Args('active') active: boolean) {
    return this.saveAndRefreshPublicContent(this.blogService.setTopicActive(user.organizationId!, id, active));
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => BlogPageSettingsModel)
  saveBlogPageSettings(@CurrentUser() user: RequestUser, @Args('input') input: BlogPageSettingsInput) {
    return this.saveAndRefreshPublicContent(this.blogService.savePageSettings(user.organizationId!, input));
  }

  @ResolveField(() => String, { nullable: true })
  coverImageKey(@Parent() article: BlogArticleModel) {
    return isBlogImageKey(article.coverImageKey) ? article.coverImageKey : null;
  }

  @ResolveField(() => String, { nullable: true })
  coverImageUrl(@Parent() article: BlogArticleModel) {
    return imageUrl(this.storage, article.coverImageKey);
  }

  @ResolveField(() => [BlogTopicModel])
  async topics(@Parent() article: Blog & { resolvedTopics?: BlogTopicModel[] }) {
    const catalog = article.resolvedTopics ?? await this.blogService.findTopics(article.organizationId);
    return article.topics.map((topic, sortOrder) => catalog.find(({ slug, name }) => slug === topic || name === topic)
      ?? { id: topic, name: topic, slug: topic, description: '', imageKey: null, sortOrder, isActive: true });
  }

  @ResolveField(() => String, { nullable: true })
  async topic(@Parent() article: PublicArticleSource) {
    const [topic] = article.topics;
    if (!topic) return null;
    const resolvedTopics = article.resolvedTopics ?? await this.blogService.findTopics(article.organizationId);
    return topicLabel({ resolvedTopics }, topic);
  }

  @ResolveField(() => [BlogArticleSectionModel])
  sections(@Parent() article: PublicArticleSource) {
    return readBlogSections(article.sections);
  }

  @ResolveField(() => Int)
  readTime(@Parent() article: PublicArticleSource) {
    if (article.readingMinutes != null) return article.readingMinutes;
    const words = [article.summary, ...readBlogSections(article.sections).map((section) => section.body)].join(' ').trim().split(/\s+/).length;
    return Math.max(1, Math.ceil(words / 200));
  }
}

@Resolver(() => BlogTopicModel)
export class BlogTopicResolver {
  constructor(private readonly storage: StorageService) {}

  @ResolveField(() => String, { nullable: true })
  imageKey(@Parent() topic: BlogTopicModel) {
    return isBlogImageKey(topic.imageKey) ? topic.imageKey : null;
  }

  @ResolveField(() => String, { nullable: true })
  imageUrl(@Parent() topic: BlogTopicModel) {
    return imageUrl(this.storage, topic.imageKey);
  }
}
