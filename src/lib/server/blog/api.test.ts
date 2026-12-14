import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	addPicture,
	articleStatus,
	correctArticle,
	createArticle,
	publishArticle,
	unpublishArticle,
	type Deps
} from './api';
import { parseBody } from './markdown';
import { folderStore, type BlogStore } from './store';

const KEY = 'blog-key';
const ARTICLE = {
	slug: 'moon-signs',
	title: 'What your Moon sign says',
	description: 'The Moon sign in plain words.',
	body: 'Some text.\n\n## More\n\nAnd more.',
	tags: ['Birth chart'],
	language: 'en'
};

/** A JPEG of this size, as far as it is ever read. `fill` makes it another picture. */
function jpeg(width: number, height: number, fill = 0, length = 64): string {
	const bytes = Buffer.alloc(length, fill);
	bytes.set([0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, height >> 8, height & 255, width >> 8, width & 255, 1, 1, 17, 0]);
	bytes.set([0xff, 0xda], 15);
	bytes.set([0xff, 0xd9], length - 2);
	return bytes.toString('base64');
}

let dir: string;
let deps: Deps;
let store: BlogStore;
let time: number;
const refresh = vi.fn<Deps['refresh']>();

beforeEach(() => {
	dir = mkdtempSync(join(tmpdir(), 'blog-'));
	store = folderStore(dir);
	time = Date.parse('2026-12-01T10:00:00Z');
	let tokens = 0;
	refresh.mockReset().mockResolvedValue(true);
	deps = {
		key: KEY,
		store,
		origin: 'https://s.test',
		refresh,
		// A day later each time.
		now: () => new Date((time += 86_400_000)),
		newToken: () => `token-${++tokens}`
	};
});
afterEach(() => {
	rmSync(dir, { recursive: true });
	vi.restoreAllMocks();
});

const request = (body?: unknown, auth: string | null = `Bearer ${KEY}`) =>
	new Request('https://s.test/', {
		method: 'POST',
		headers: auth ? { authorization: auth } : {},
		body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
	});
/** The status of an answer, and its body. */
async function read(answer: Promise<Response>) {
	const response = await answer;
	expect(response.headers.get('cache-control')).toBe('no-store');
	return { status: response.status, ...(await response.json()) };
}
const create = (change?: object) => read(createArticle(request({ ...ARTICLE, ...change }), deps));
const picture = (change?: object, slug = 'moon-signs') =>
	read(addPicture(request({ alt: 'A Moon', jpeg: jpeg(1200, 800), top: true, ...change }), slug, deps));
const publish = (slug = 'moon-signs') => read(publishArticle(request(), slug, deps));
const correct = (change?: object) => read(correctArticle(request({ ...ARTICLE, ...change }), 'moon-signs', deps));
const unpublish = () => read(unpublishArticle(request(), 'moon-signs', deps));
const status = (slug = 'moon-signs') =>
	read(articleStatus(new Request('https://s.test/', { headers: { authorization: `Bearer ${KEY}` } }), slug, deps));

describe('every call', () => {
	it('needs the key, and an unset key opens nothing', async () => {
		for (const auth of [null, 'Bearer wrong', KEY])
			expect((await read(createArticle(request(ARTICLE, auth), deps))).status).toBe(401);
		expect((await read(createArticle(request(ARTICLE, 'Bearer '), { ...deps, key: '' }))).status).toBe(401);
		expect(await store.articles()).toEqual([]);
	});
	it('says when the body is not JSON, or too long, or there is no storage', async () => {
		expect(await read(createArticle(request('{'), deps))).toMatchObject({ status: 400, error: 'not_json' });
		expect(await read(createArticle(request('x'.repeat(700_001)), deps))).toMatchObject({ status: 413 });
		expect(await read(createArticle(request(ARTICLE), { ...deps, store: null }))).toMatchObject({
			status: 503,
			error: 'no_storage'
		});
	});
	it('says when the storage is down, without the article in the log', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		await create();
		await picture();
		const down = async () => {
			throw new TypeError('secret text');
		};
		deps.store = { ...store, read: down, create: down, replace: down };
		for (const answer of [create(), picture(), publish(), correct(), unpublish(), status()])
			expect(await answer).toMatchObject({ status: 503, error: 'storage_unavailable' });
		expect(refresh).not.toHaveBeenCalled();
		expect(log.mock.calls.flat()).not.toContain('secret text');
	});
	it('knows no article at an address that is none', async () => {
		for (const slug of ['sun-signs', '../moon-signs', 'birth-chart-chatgpt'])
			expect(await status(slug)).toMatchObject({ status: 404, error: 'not_found' });
	});
});

describe('creating', () => {
	it('makes a draft with a private preview, and shows it nowhere', async () => {
		expect(await create()).toMatchObject({
			status: 201,
			article: {
				slug: 'moon-signs',
				status: 'draft',
				address: null,
				preview: 'https://s.test/blog/preview/moon-signs/token-1/',
				published: null,
				updated: null
			}
		});
		expect(refresh).not.toHaveBeenCalled();
	});
	it('gives the same article when it is sent twice, also at the same moment', async () => {
		const [a, b] = await Promise.all([create(), create()]);
		expect([a.status, b.status].toSorted()).toEqual([200, 201]);
		expect(a.article).toEqual(b.article);
		expect(await store.articles()).toHaveLength(1);
	});
	it('refuses another article at an address in use, also one of the code', async () => {
		await create();
		expect(await create({ title: 'Another' })).toMatchObject({ status: 409, error: 'address_in_use' });
		expect(await create({ slug: 'birth-chart-chatgpt' })).toMatchObject({ status: 409, error: 'address_in_use' });
		expect((await store.read('moon-signs'))?.record.title).toBe(ARTICLE.title);
	});
	it('says what is wrong and saves nothing', async () => {
		const answer = await create({ title: '', body: 'One\n\ntwo — three' });
		expect(answer).toMatchObject({ status: 422, error: 'invalid' });
		expect(answer.problems).toEqual([
			{ field: 'title', message: 'Missing.' },
			{ field: 'body', line: 3, message: 'No long dashes: use a comma, a colon or a full stop.' }
		]);
		expect(await store.articles()).toEqual([]);
	});
	it('refuses a picture in the text that was never sent', async () => {
		const answer = await create({ body: `Text.\n\n![A Moon](/blog/pictures/${'a'.repeat(32)}-1200x800.jpg)` });
		expect(answer).toMatchObject({ status: 422, problems: [{ field: 'body' }] });
	});
});

describe('pictures', () => {
	beforeEach(() => create());
	it('keeps the article’s own picture, and gives one for the text its Markdown', async () => {
		const top = await picture();
		expect(top).toMatchObject({ status: 200, article: { picture: { width: 1200, height: 800, alt: 'A Moon' } } });
		expect(top.article.picture.src).toMatch(/^https:\/\/s\.test\/blog\/pictures\/[0-9a-f]{32}-1200x800\.jpg$/);
		const other = await picture({ top: false, alt: 'A [big] *Moon*', jpeg: jpeg(800, 900) });
		expect(other.article.picture).toEqual(top.article.picture);
		expect(await correct({ body: `Text.\n\n${other.picture.markdown}` })).toMatchObject({ status: 200 });
		expect(await store.picture(other.picture.src.slice('/blog/pictures/'.length))).not.toBeNull();
	});
	it('gives Markdown that comes back as the same alt text, whatever is in it', async () => {
		for (const alt of [
			'see [chart](/x/)',
			'[x](javascript:1)',
			'a *b* _c_ <d> &amp; `e` ~~f~~ \\ ![g]',
			'www.example.com'
		]) {
			const { picture: sent } = await picture({ top: false, alt });
			expect(parseBody(`Text.\n\n${sent.markdown}`), alt).toMatchObject({
				problems: [],
				blocks: [{}, { t: 'img', alt }]
			});
		}
	});
	it('refuses what is no JPEG, or the wrong shape, size or weight, or has no alt text', async () => {
		const problems = async (change: object) =>
			(await picture(change)).problems?.map((p: { message: string }) => p.message);
		expect(await problems({ alt: ' ' })).toEqual(['Missing.']);
		expect(await problems({ Top: true })).toEqual(['Unknown field. A picture has: alt, jpeg, top.']);
		expect(await problems({ alt: 'a – b' })).toHaveLength(1);
		expect(await problems({ jpeg: undefined })).toEqual(['Missing.']);
		expect((await problems({ jpeg: Buffer.from('<svg/>').toString('base64') }))[0]).toMatch(/^Not a whole JPEG/);
		expect((await problems({ jpeg: `data:image/jpeg;base64,${jpeg(1200, 800)}` }))[0]).toMatch(/^Not a whole JPEG/);
		expect((await problems({ jpeg: jpeg(1200, 630) }))[0]).toMatch(/3:2/);
		expect((await problems({ jpeg: jpeg(900, 600) }))[0]).toMatch(/^From 1200 to 2400/);
		expect((await problems({ jpeg: jpeg(1200, 800, 0, 400 * 1024 + 1) }))[0]).toMatch(/^At most 400 KB/);
		expect((await store.read('moon-signs'))?.record.picture).toBeNull();
	});
});

describe('publishing', () => {
	it('needs the picture', async () => {
		await create();
		expect(await publish()).toMatchObject({ status: 422, problems: [{ field: 'picture' }] });
		expect((await status()).article.status).toBe('draft');
	});
	it('puts it online and refreshes the pages, and once more when asked again', async () => {
		await create();
		await picture();
		const first = await publish();
		expect(first).toMatchObject({
			status: 200,
			article: { status: 'published', address: 'https://s.test/blog/moon-signs/', updated: null }
		});
		expect(await publish()).toEqual(first);
		expect(refresh.mock.calls).toEqual([
			['moon-signs', true],
			['moon-signs', true]
		]);
	});
	it('says when the pages did not refresh, and the same call repairs it', async () => {
		await create();
		await picture();
		refresh.mockResolvedValueOnce(false);
		expect(await publish()).toMatchObject({
			status: 502,
			error: 'pages_not_refreshed',
			article: { status: 'published' }
		});
		expect(await publish()).toMatchObject({ status: 200 });
	});
});

describe('correcting', () => {
	it('changes a draft quietly', async () => {
		await create();
		expect(await correct({ title: 'Better' })).toMatchObject({
			status: 200,
			article: { title: 'Better', updated: null }
		});
		expect(refresh).not.toHaveBeenCalled();
	});
	it('changes a published article at once, with the day, but not for the same text again', async () => {
		await create();
		await picture();
		const { article } = await publish();
		expect((await correct()).article).toEqual(article);
		const better = await correct({ title: 'Better' });
		expect(better.article).toMatchObject({ title: 'Better', published: article.published });
		expect(better.article.updated > article.published).toBe(true);
		expect((await correct({ title: 'Better' })).article).toEqual(better.article);
		expect(refresh).toHaveBeenCalledTimes(4);
		const other = await picture({ jpeg: jpeg(1200, 800, 1) });
		expect(other.article.updated > better.article.updated).toBe(true);
	});
	it('pins and unpins without calling that an update, and keeps the time of the pin', async () => {
		await create();
		await picture();
		await publish();
		const pinnedAt = async () => (await store.read('moon-signs'))!.record.pinnedAt;
		expect(await correct({ pinned: true })).toMatchObject({ article: { pinned: true, updated: null } });
		const since = await pinnedAt();
		expect(since).not.toBeNull();
		await correct({ pinned: true, title: 'Better' });
		expect(await pinnedAt()).toBe(since);
		await correct({ title: 'Better' });
		expect(await pinnedAt()).toBeNull();
	});
	it('refuses a correction that is wrong, and one that another call overtook', async () => {
		await create();
		expect(await correct({ body: '<b>x</b>' })).toMatchObject({ status: 422 });
		expect(await correct({ slug: 'sun-signs' })).toMatchObject({ status: 422, problems: [{ field: 'slug' }] });
		deps.store = {
			...store,
			read: async (slug) => {
				const found = await store.read(slug);
				return found && { ...found, version: 'old' };
			}
		};
		expect(await correct({ title: 'Better' })).toMatchObject({ status: 409, error: 'changed_meanwhile' });
	});
});

describe('unpublishing', () => {
	it('takes it offline, and publishing again keeps its first day', async () => {
		await create({ pinned: true });
		expect(await unpublish()).toMatchObject({ status: 409, error: 'not_published' });
		await picture();
		const { article } = await publish();
		expect(await unpublish()).toMatchObject({ status: 200, article: { status: 'unpublished', address: null } });
		expect(refresh).toHaveBeenLastCalledWith('moon-signs', false);
		expect((await store.read('moon-signs'))?.record.pinnedAt).toBeNull();
		expect((await publish()).article).toEqual(article);
	});
});
