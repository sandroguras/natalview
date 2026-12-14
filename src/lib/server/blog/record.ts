import type { Article, Picture, Tag } from '$lib/content/blog';
import { SITE_NAME } from '$lib/site';

/** What the external publisher writes. */
export interface ArticleFields {
	slug: string;
	/** The heading, also the first part of the page's title. */
	title: string;
	/** For search results and for the article on top of the list. */
	description: string;
	/** Markdown (markdown.ts). */
	body: string;
	tags: [Tag, ...Tag[]];
	/** English only for now. */
	language: 'en';
	pinned: boolean;
}

export interface StoredArticle extends ArticleFields {
	status: 'draft' | 'published' | 'unpublished';
	minutes: number;
	picture: Picture | null;
	/** When the pin was set: of several pinned articles the newest pin counts. */
	pinnedAt: string | null;
	/** ISO times. `published` is the first time it went out, `updated` the last correction after that. */
	created: string;
	published: string | null;
	updated: string | null;
	/** The secret part of the preview's address. */
	previewToken: string;
}

/** A published article as the pages and the build's copy have it. */
export type PublishedArticle = Omit<StoredArticle, 'previewToken'>;

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const articlePath = (slug: string): Article['path'] => `/blog/${slug}/`;

const day = (time: string) => time.slice(0, 10);

/** The article as the pages know it. A draft's preview shows the day it was made. */
export const toArticle = (record: PublishedArticle): Article => ({
	path: articlePath(record.slug),
	heading: record.title,
	title: `${record.title} | ${SITE_NAME}`,
	description: record.description,
	published: day(record.published ?? record.created),
	updated: record.updated ? day(record.updated) : undefined,
	tags: record.tags,
	minutes: record.minutes,
	picture: record.picture ?? undefined
});
