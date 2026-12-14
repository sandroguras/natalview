import { timingSafeEqual } from 'node:crypto';
import { error } from '@sveltejs/kit';
import { parseBody } from '$lib/server/blog/markdown';
import { SLUG, toArticle } from '$lib/server/blog/record';
import { blogStore } from '$lib/server/blog/site';
import type { PageServerLoad } from './$types';

/** An article as it is stored now, published or not, for whoever has its private link. Never saved, never indexed. */
export const prerender = false;

const matches = (a: string, b: string) => {
	const [x, y] = [Buffer.from(a), Buffer.from(b)];
	return x.length === y.length && timingSafeEqual(x, y);
};

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	const store = blogStore();
	if (!store || !SLUG.test(params.slug)) error(404);
	const found = await store.read(params.slug).catch(() => error(503));
	if (!found || !matches(params.token, found.record.previewToken)) error(404);
	setHeaders({
		'cache-control': 'private, no-store',
		'x-robots-tag': 'noindex, nofollow',
		// The address is the secret: other sites must not get it from a link or a picture.
		'referrer-policy': 'no-referrer'
	});
	const { record } = found;
	return { article: toArticle(record), blocks: parseBody(record.body).blocks, status: record.status };
};
