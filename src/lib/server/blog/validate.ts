import { readingMinutes } from '$lib/content/articleBody';
import { ARTICLES, TAGS, type Tag } from '$lib/content/blog';
import { LONG_DASH, NO_DASHES, PICTURE_NAME, PICTURES, hasWords, parseBody, type Problem } from './markdown';
import { SLUG, articlePath, type ArticleFields } from './record';

/** With " | NatalView" after it, a title of 53 characters is the longest that search results show whole (65). */
export const MAX_TITLE = 53;
export const MAX_DESCRIPTION = 160;
export const MAX_BODY = 60_000;
export const MAX_ALT = 250;
export const MAX_SLUG = 80;

/** Addresses under /blog/ that are something else. */
const RESERVED = ['preview', 'pictures', 'index'];

/** Whether the site's own code has this address: an article in the code, or a page that is no article. */
export const takenByCode = (slug: string): boolean =>
	RESERVED.includes(slug) || ARTICLES.some((a) => a.path === articlePath(slug));

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Line breaks, control characters, spaces of no width, and marks that turn the direction of the text. */
const INVISIBLE = /[\p{Cc}\u2028\u2029\u200b\u202a-\u202e\u2066-\u2069\ufeff]/u;

/** One line of copy: there, not too long, with no long dash and no line break. */
export function checkLine(field: string, value: unknown, max: number): { text: string; problems: Problem[] } {
	const text = typeof value === 'string' ? value.trim() : '';
	if (!hasWords(text)) return { text, problems: [{ field, message: text ? 'Needs words.' : 'Missing.' }] };
	const problems: Problem[] = [];
	if (text.length > max) problems.push({ field, message: `At most ${max} characters. This has ${text.length}.` });
	if (LONG_DASH.test(text)) problems.push({ field, message: NO_DASHES });
	if (INVISIBLE.test(text)) problems.push({ field, message: 'One line only, without invisible characters.' });
	return { text, problems };
}

export interface CheckedArticle {
	fields: ArticleFields;
	minutes: number;
	/** The names of the pictures in the text, which the store must have. */
	pictures: string[];
}

/**
 * The article as it was sent, checked. `slug` is the address in the call, for a correction: the one in the article
 * may then be left out, and may not differ.
 */
export function parseArticle(input: unknown, slug?: string): { article: CheckedArticle } | { problems: Problem[] } {
	if (!isObject(input)) return { problems: [{ field: 'article', message: 'Send one JSON object.' }] };
	const problems: Problem[] = [];

	const known = ['slug', 'title', 'description', 'body', 'tags', 'language', 'pinned'];
	for (const key of Object.keys(input))
		if (!known.includes(key))
			problems.push({ field: key, message: `Unknown field. An article has: ${known.join(', ')}.` });

	const address = input.slug ?? slug;
	if (typeof address !== 'string' || !address) problems.push({ field: 'slug', message: 'Missing.' });
	else if (!SLUG.test(address) || address.length > MAX_SLUG)
		problems.push({
			field: 'slug',
			message: `Lower-case letters, digits and single hyphens, at most ${MAX_SLUG} characters.`
		});
	else if (slug !== undefined && address !== slug)
		problems.push({ field: 'slug', message: 'The address of an article can’t change.' });

	const title = checkLine('title', input.title, MAX_TITLE);
	const description = checkLine('description', input.description, MAX_DESCRIPTION);
	problems.push(...title.problems, ...description.problems);

	const tags = Array.isArray(input.tags) ? input.tags : [];
	if (!tags.length) problems.push({ field: 'tags', message: `Missing. At least one of: ${TAGS.join(', ')}.` });
	else if (tags.some((t) => !TAGS.includes(t as Tag)) || new Set(tags).size !== tags.length)
		problems.push({ field: 'tags', message: `Each tag once, and only these: ${TAGS.join(', ')}.` });

	if (input.language !== 'en')
		problems.push({
			field: 'language',
			message: input.language ? 'Only "en" for now.' : 'Missing. Only "en" for now.'
		});
	if (input.pinned !== undefined && typeof input.pinned !== 'boolean')
		problems.push({ field: 'pinned', message: 'true or false.' });

	const body = typeof input.body === 'string' ? input.body.replace(/\r\n?/g, '\n').trim() : '';
	if (!body) problems.push({ field: 'body', message: 'Missing.' });
	else if (body.length > MAX_BODY)
		problems.push({ field: 'body', message: `At most ${MAX_BODY} characters. This has ${body.length}.` });
	const read = body && body.length <= MAX_BODY ? parseBody(body) : { blocks: [], problems: [] };
	problems.push(...read.problems);

	if (problems.length) return { problems };
	return {
		article: {
			fields: {
				slug: address as string,
				title: title.text,
				description: description.text,
				body,
				// In the order the list offers them, so the same tags in another order are the same article.
				tags: TAGS.filter((t) => tags.includes(t)) as [Tag, ...Tag[]],
				language: 'en',
				pinned: input.pinned === true
			},
			minutes: readingMinutes(read.blocks),
			pictures: read.blocks.flatMap((b) => (b.t === 'img' ? [b.src.slice(PICTURES.length)] : []))
		}
	};
}

export const isPictureName = (name: string): boolean => PICTURE_NAME.test(name);
