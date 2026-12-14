import { afterEach, describe, expect, it, vi } from 'vitest';
import { ARTICLES, topArticle } from '$lib/content/blog';
import { allArticles, publishedArticle, publishedArticles } from './articles';
import type { StoredArticle } from './record';
import type { BlogStore } from './store';

const record = (slug: string, change: Partial<StoredArticle> = {}): StoredArticle => ({
	slug,
	title: slug,
	description: 'x',
	body: 'x',
	tags: ['Map'],
	language: 'en',
	pinned: false,
	status: 'published',
	minutes: 1,
	picture: null,
	pinnedAt: null,
	created: '2026-12-01T10:00:00.000Z',
	published: '2027-01-02T10:00:00.000Z',
	updated: null,
	previewToken: 'secret',
	...change
});
const store = (records: StoredArticle[]) =>
	({
		articles: async () => records,
		read: async (slug: string) => {
			const found = records.find((r) => r.slug === slug);
			return found ? { record: found, version: '1' } : null;
		}
	}) as unknown as BlogStore;
const fails = async () => {
	throw new Error('down');
};
const down = { articles: fails, read: fails } as unknown as BlogStore;
afterEach(() => vi.restoreAllMocks());

describe('the published articles', () => {
	it('never include a draft or one that was taken down', async () => {
		const all = store([record('a'), record('b', { status: 'draft' }), record('c', { status: 'unpublished' })]);
		expect((await publishedArticles(all)).records.map((r) => r.slug)).toEqual(['a']);
		expect((await publishedArticle(all, 'a')).record?.slug).toBe('a');
		for (const slug of ['b', 'c', 'd'])
			expect(await publishedArticle(all, slug)).toEqual({ record: null, standIn: false });
	});
	it('come from the build’s copy while the store is down, and say so', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const copy = [record('a')];
		expect(await publishedArticles(down, copy)).toEqual({ records: copy, standIn: true });
		expect(await publishedArticle(down, 'a', copy)).toEqual({ record: copy[0], standIn: true });
		// Perhaps published since the build: "can't tell" must not become "not there".
		expect(await publishedArticle(down, 'b', copy)).toEqual({ record: null, standIn: true });
	});
	it('are not those of the copy once the store answers', async () => {
		expect(await publishedArticle(store([]), 'a', [record('a')])).toEqual({ record: null, standIn: false });
	});
	it('are none without a store', async () => {
		expect(await publishedArticles(null, [])).toEqual({ records: [], standIn: false });
	});
});

describe('allArticles', () => {
	const paths = (records: StoredArticle[]) => allArticles(records).map((a) => a.path);
	it('sorts both kinds by the day they came out, newest first', () => {
		const [own] = ARTICLES;
		expect(
			paths([
				record('old', { published: '2026-01-01T10:00:00.000Z' }),
				record('new'),
				record('newer', { published: '2027-01-02T11:00:00.000Z' })
			])
		).toEqual(['/blog/newer/', '/blog/new/', own.path, '/blog/old/']);
	});
	it('has one pin, the newest', () => {
		const all = allArticles([
			record('a', { pinned: true, pinnedAt: '2027-01-05T10:00:00.000Z' }),
			record('b', { pinned: true, pinnedAt: '2027-01-03T10:00:00.000Z' }),
			record('c', { published: '2027-01-09T10:00:00.000Z' })
		]);
		expect(all.filter((a) => a.pinned).map((a) => a.path)).toEqual(['/blog/a/']);
		expect(topArticle(all)?.path).toBe('/blog/a/');
	});
	it('leaves an address to the code', () => {
		expect(paths([record('birth-chart-chatgpt')])).toEqual(ARTICLES.map((a) => a.path));
	});
	it('gives the pages no secret', () => {
		expect(JSON.stringify(allArticles([record('a')]))).not.toContain('secret');
	});
});
