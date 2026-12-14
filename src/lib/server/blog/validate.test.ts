import { describe, expect, it } from 'vitest';
import { jpegSize } from './jpeg';
import { toArticle, type StoredArticle } from './record';
import { parseArticle, takenByCode } from './validate';

const SENT = {
	slug: 'moon-signs',
	title: 'What your Moon sign says',
	description: 'The Moon sign in plain words.',
	body: 'Some text.\n\n## More\n\nAnd more.',
	tags: ['Vedic', 'Birth chart'],
	language: 'en'
};
/** "field: message" of every problem. */
const refused = (change: Record<string, unknown>, slug?: string) => {
	const found = parseArticle({ ...SENT, ...change }, slug);
	return 'problems' in found ? found.problems.map((p) => `${p.field}: ${p.message}`) : [];
};

describe('parseArticle', () => {
	it('takes a whole article, its tags in the order of the list', () => {
		expect(parseArticle(SENT)).toEqual({
			article: {
				fields: { ...SENT, tags: ['Birth chart', 'Vedic'], pinned: false },
				minutes: 1,
				pictures: []
			}
		});
	});
	it('names every missing field at once', () => {
		const found = parseArticle({});
		expect('problems' in found && found.problems.map((p) => p.field)).toEqual([
			'slug',
			'title',
			'description',
			'tags',
			'language',
			'body'
		]);
		for (const input of [null, [], 'x', 3]) expect(parseArticle(input)).toHaveProperty('problems');
	});
	it('refuses addresses that are no address', () => {
		for (const slug of ['Moon', 'moon signs', 'moon--signs', '-moon', 'moon-', '../x', 'a/b', 'x'.repeat(81), 7])
			expect(refused({ slug }), String(slug)).toHaveLength(1);
	});
	it('keeps the address in a correction', () => {
		expect(refused({ slug: undefined }, 'moon-signs')).toEqual([]);
		expect(refused({}, 'moon-signs')).toEqual([]);
		expect(refused({}, 'sun-signs')[0]).toMatch(/^slug: The address/);
	});
	it('refuses long dashes, long lines, unknown tags, languages and fields', () => {
		expect(refused({ title: 'Moon — signs' })[0]).toMatch(/^title: No long dashes/);
		expect(refused({ description: 'Moon – signs' })[0]).toMatch(/^description: No long dashes/);
		expect(refused({ title: 'x'.repeat(54) })).toEqual(['title: At most 53 characters. This has 54.']);
		expect(refused({ description: 'x'.repeat(161) })).toEqual([
			'description: At most 160 characters. This has 161.'
		]);
		expect(refused({ title: 'a\nb' })).toEqual(['title: One line only, without invisible characters.']);
		expect(refused({ title: 'a\u2028b' })).toHaveLength(1);
		for (const title of ['\u200b', '...', ' ']) expect(refused({ title }), title).toHaveLength(1);
		expect(refused({ tags: ['Cooking'] })[0]).toMatch(/^tags: Each tag once, and only these: AI, /);
		expect(refused({ tags: ['Map', 'Map'] })).toHaveLength(1);
		expect(refused({ language: 'de' })).toEqual(['language: Only "en" for now.']);
		expect(refused({ pinned: 'yes' })).toEqual(['pinned: true or false.']);
		expect(refused({ author: 'x' })[0]).toMatch(/^author: Unknown field/);
		expect(refused({ body: '<b>x</b>' })).toEqual(['body: No HTML: use Markdown only.']);
		expect(refused({ body: 'x'.repeat(60_001) })).toHaveLength(1);
	});
	it('lists the pictures in the text', () => {
		const name = `${'b'.repeat(32)}-800x600.jpg`;
		expect(parseArticle({ ...SENT, body: `Text.\n\n![A wheel](/blog/pictures/${name})` })).toMatchObject({
			article: { pictures: [name] }
		});
	});
	it('knows the addresses of the code', () => {
		for (const slug of ['birth-chart-chatgpt', 'preview', 'pictures']) expect(takenByCode(slug)).toBe(true);
		expect(takenByCode('moon-signs')).toBe(false);
	});
});

describe('toArticle', () => {
	const record: StoredArticle = {
		...SENT,
		tags: ['Vedic'],
		language: 'en',
		pinned: false,
		status: 'published',
		minutes: 4,
		picture: null,
		pinnedAt: null,
		created: '2026-12-01T10:00:00.000Z',
		published: '2026-12-02T10:00:00.000Z',
		updated: null,
		previewToken: 'secret'
	};
	it('gives the pages what they need, and never the preview secret', () => {
		expect(toArticle(record)).toEqual({
			path: '/blog/moon-signs/',
			heading: 'What your Moon sign says',
			title: 'What your Moon sign says | NatalView',
			description: 'The Moon sign in plain words.',
			published: '2026-12-02',
			tags: ['Vedic'],
			minutes: 4
		});
		expect(toArticle({ ...record, updated: '2026-12-05T10:00:00.000Z' }).updated).toBe('2026-12-05');
		expect(toArticle({ ...record, published: null }).published).toBe('2026-12-01');
	});
});

describe('jpegSize', () => {
	const jpeg = (...parts: number[]) => new Uint8Array([0xff, 0xd8, ...parts]);
	const frame = [0xff, 0xc0, 0, 11, 8, 0x03, 0x20, 0x04, 0xb0, 1, 1, 0x11, 0];
	const scan = [0xff, 0xda, 0, 2, 7, 7, 0xff, 0xd9];
	it('finds the size behind other parts of the file', () => {
		expect(jpegSize(jpeg(...frame, ...scan))).toEqual({ width: 1200, height: 800 });
		expect(jpegSize(jpeg(0xff, 0xe0, 0, 4, 1, 2, 0xff, ...frame, ...scan))).toEqual({ width: 1200, height: 800 });
	});
	it('says no to a file that was cut short', () => {
		expect(jpegSize(jpeg(...frame))).toBeNull();
		expect(jpegSize(jpeg(...frame, ...scan.slice(0, -1)))).toBeNull();
	});
	it('says no to anything else', () => {
		for (const bytes of [
			new Uint8Array(),
			new TextEncoder().encode('<svg onload=x>'),
			jpeg(),
			jpeg(0xff, 0xe0, 0, 4),
			jpeg(0xff, 0xda, 0, 2, 0, 0, 0, 0, 0)
		])
			expect(jpegSize(bytes)).toBeNull();
	});
});
