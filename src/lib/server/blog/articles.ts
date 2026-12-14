// The published articles, for the pages. They come from the store. When it does not answer, the copy that the last
// build took along stands in (scripts/blog-snapshot.mjs), and the page says so with a 503: then Vercel keeps the page
// it has saved, and saves the copy's for nobody.
import { ARTICLES, type Article } from '$lib/content/blog';
import { toArticle, type PublishedArticle } from './record';
import type { BlogStore } from './store';
import { takenByCode } from './validate';

const COPY: readonly PublishedArticle[] =
	Object.values(import.meta.glob<PublishedArticle[]>('./snapshot.json', { eager: true, import: 'default' }))[0] ?? [];

const down = (err: unknown) => console.error('blog: storage', (err as Error)?.constructor?.name);

export async function publishedArticles(
	store: BlogStore | null,
	copy = COPY
): Promise<{ records: readonly PublishedArticle[]; standIn: boolean }> {
	if (!store) return { records: copy, standIn: false };
	try {
		return { records: (await store.articles()).filter((r) => r.status === 'published'), standIn: false };
	} catch (err) {
		down(err);
		return { records: copy, standIn: true };
	}
}

/** One of them. Null with `standIn`: it may well exist, but nobody can tell right now. */
export async function publishedArticle(
	store: BlogStore | null,
	slug: string,
	copy = COPY
): Promise<{ record: PublishedArticle | null; standIn: boolean }> {
	const copied = copy.find((r) => r.slug === slug) ?? null;
	if (!store) return { record: copied, standIn: false };
	try {
		const found = await store.read(slug);
		return { record: found?.record.status === 'published' ? found.record : null, standIn: false };
	} catch (err) {
		down(err);
		return { record: copied, standIn: true };
	}
}

/**
 * The blog's articles of both kinds, newest first. The newest pin among the published ones is the pin: it takes the
 * place of one in the code.
 */
export function allArticles(records: readonly PublishedArticle[]): Article[] {
	// An address the code has taken since is the code's.
	const stored = records.filter((r) => !takenByCode(r.slug));
	const pinned = stored.filter((r) => r.pinnedAt).sort((a, b) => (a.pinnedAt! < b.pinnedAt! ? 1 : -1))[0];
	return [
		...stored.map((r) => ({ at: r.published!, article: { ...toArticle(r), pinned: r === pinned || undefined } })),
		...ARTICLES.map((a) => ({ at: a.published, article: pinned ? { ...a, pinned: undefined } : a }))
	]
		.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
		.map(({ article }) => article);
}
