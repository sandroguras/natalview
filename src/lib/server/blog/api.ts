// The blog API's calls, apart from SvelteKit so they can be tested directly. docs/blog-api.md describes them for
// whoever uses them.
import { createHash } from 'node:crypto';
import { authorized, json } from '$lib/server/chartApi/handle';
import { jpegSize } from './jpeg';
import { PICTURES, type Problem } from './markdown';
import { SLUG, articlePath, type ArticleFields, type StoredArticle } from './record';
import { Conflict, type BlogStore, type Versioned } from './store';
import { MAX_ALT, checkLine, parseArticle, takenByCode } from './validate';

export interface Deps {
	key: string;
	store: BlogStore | null;
	/** Where the pages are, with no slash at the end. */
	origin: string;
	/** Makes the pages again (refresh.ts). `live`: whether the article should be there. */
	refresh(slug: string, live: boolean): Promise<boolean>;
	now(): Date;
	newToken(): string;
}

export const MAX_PICTURE_BYTES = 400 * 1024;
/** A picture as base64 is a third longer than its bytes. */
const MAX_REQUEST = 700_000;

const refuse = (status: number, error: string, message: string, more?: object) =>
	json(status, { error, message, ...more });
const invalid = (problems: Problem[]) =>
	refuse(422, 'invalid', 'Nothing was saved. Fix the problems and send it again.', { problems });

/** What every call answers about an article. */
const view = (record: StoredArticle, { origin }: Deps) => ({
	slug: record.slug,
	status: record.status,
	address: record.status === 'published' ? origin + articlePath(record.slug) : null,
	preview: `${origin}/blog/preview/${record.slug}/${record.previewToken}/`,
	title: record.title,
	language: record.language,
	tags: record.tags,
	pinned: record.pinned,
	picture: record.picture && { ...record.picture, src: origin + record.picture.src },
	created: record.created,
	published: record.published,
	updated: record.updated
});

const fieldsOf = (r: ArticleFields): ArticleFields => ({
	slug: r.slug,
	title: r.title,
	description: r.description,
	body: r.body,
	tags: r.tags,
	language: r.language,
	pinned: r.pinned
});
const same = (a: object | null, b: object | null) => JSON.stringify(a) === JSON.stringify(b);

/** What all calls share: the key, the store, the JSON, and an answer when the store fails. */
async function call(
	request: Request,
	deps: Deps,
	run: (store: BlogStore, input: unknown) => Promise<Response>
): Promise<Response> {
	if (!authorized(request.headers.get('authorization'), deps.key))
		return refuse(401, 'unauthorized', 'Send the header "Authorization: Bearer" with the blog’s key.');
	if (!deps.store) return refuse(503, 'no_storage', 'This deployment has no storage for articles.');
	let input: unknown;
	const raw = request.method === 'GET' ? '' : await request.text();
	if (raw.length > MAX_REQUEST)
		return refuse(413, 'too_large', `At most ${MAX_PICTURE_BYTES / 1024} KB for a picture.`);
	if (raw) {
		try {
			input = JSON.parse(raw);
		} catch {
			return refuse(400, 'not_json', 'The body is not valid JSON.');
		}
	}
	try {
		return await run(deps.store, input);
	} catch (err) {
		if (err instanceof Conflict)
			return refuse(
				409,
				'changed_meanwhile',
				'Another call changed this article at the same moment. Send it again.'
			);
		// Only the kind of failure: the message could hold the article.
		console.error('blog api: storage', (err as Error)?.constructor?.name);
		return refuse(
			503,
			'storage_unavailable',
			'The storage did not answer. Published pages stay online. Send it again later.'
		);
	}
}

const notFound = () => refuse(404, 'not_found', 'The API has no article at this address.');
const find = async (store: BlogStore, slug: string): Promise<Versioned | null> =>
	SLUG.test(slug) ? store.read(slug) : null;

/** After a change that visitors should see. The change is saved by now, so the answer says so even if this fails. */
async function show(record: StoredArticle, deps: Deps, more?: object): Promise<Response> {
	const article = view(record, deps);
	if (await deps.refresh(record.slug, record.status === 'published')) return json(200, { article, ...more });
	return refuse(
		502,
		'pages_not_refreshed',
		'Saved, but some pages still show the old version. Send the same call again.',
		{ article, ...more }
	);
}

/** Pictures in the text that were never sent. */
async function missingPictures(store: BlogStore, names: string[]): Promise<Problem[]> {
	const found = await Promise.all(names.map((name) => store.picture(name)));
	return names
		.filter((_, i) => !found[i])
		.map((name) => ({
			field: 'body',
			message: `Pictures must be sent through the API first: ${PICTURES}${name} is not one of them.`
		}));
}

/** POST /api/blog/articles */
export const createArticle = (request: Request, deps: Deps) =>
	call(request, deps, async (store, input) => {
		const read = parseArticle(input);
		if ('problems' in read) return invalid(read.problems);
		const { fields, minutes, pictures } = read.article;
		const inUse = () =>
			refuse(
				409,
				'address_in_use',
				`Another article has the address ${articlePath(fields.slug)}. Choose another slug, or correct that article with PUT.`
			);
		if (takenByCode(fields.slug)) return inUse();
		const missing = await missingPictures(store, pictures);
		if (missing.length) return invalid(missing);
		const record: StoredArticle = {
			...fields,
			status: 'draft',
			minutes,
			picture: null,
			pinnedAt: null,
			created: deps.now().toISOString(),
			published: null,
			updated: null,
			previewToken: deps.newToken()
		};
		if (await store.create(record)) return json(201, { article: view(record, deps) });
		const there = await store.read(fields.slug);
		return there && same(fieldsOf(there.record), fields)
			? json(200, { article: view(there.record, deps) })
			: inUse();
	});

/** GET /api/blog/articles/{slug} */
export const articleStatus = (request: Request, slug: string, deps: Deps) =>
	call(request, deps, async (store) => {
		const found = await find(store, slug);
		return found ? json(200, { article: view(found.record, deps) }) : notFound();
	});

/** A change to an article: one that has been public gets a new "updated" day. */
const changed = (record: StoredArticle, change: Partial<StoredArticle>, now: string): StoredArticle => ({
	...record,
	...change,
	updated: record.published ? now : null
});

/** PUT /api/blog/articles/{slug} */
export const correctArticle = (request: Request, slug: string, deps: Deps) =>
	call(request, deps, async (store, input) => {
		const found = await find(store, slug);
		if (!found) return notFound();
		const { record, version } = found;
		const read = parseArticle(input, slug);
		if ('problems' in read) return invalid(read.problems);
		const { fields, minutes, pictures } = read.article;
		const missing = await missingPictures(store, pictures);
		if (missing.length) return invalid(missing);

		const live = record.status === 'published';
		let next = record;
		if (!same(fieldsOf(record), fields)) {
			const now = deps.now().toISOString();
			// The pin is no part of the text: to set or lift it is not a correction.
			const text = !same({ ...fieldsOf(record), pinned: false }, { ...fields, pinned: false });
			const pinnedAt = live && fields.pinned ? (record.pinnedAt ?? now) : null;
			const change = { ...fields, minutes, pinnedAt };
			next = text ? changed(record, change, now) : { ...record, ...change };
			await store.replace(next, version);
		}
		return live ? show(next, deps) : json(200, { article: view(next, deps) });
	});

/** POST /api/blog/articles/{slug}/publish */
export const publishArticle = (request: Request, slug: string, deps: Deps) =>
	call(request, deps, async (store) => {
		const found = await find(store, slug);
		if (!found) return notFound();
		const { record, version } = found;
		if (!record.picture)
			return invalid([
				{
					field: 'picture',
					message: 'Missing. Send the article’s picture with "top": true before you publish it.'
				}
			]);
		if (record.status === 'published') return show(record, deps);
		const now = deps.now().toISOString();
		const next: StoredArticle = {
			...record,
			status: 'published',
			published: record.published ?? now,
			pinnedAt: record.pinned ? now : null
		};
		await store.replace(next, version);
		return show(next, deps);
	});

/** POST /api/blog/articles/{slug}/unpublish */
export const unpublishArticle = (request: Request, slug: string, deps: Deps) =>
	call(request, deps, async (store) => {
		const found = await find(store, slug);
		if (!found) return notFound();
		const { record, version } = found;
		if (record.status === 'draft')
			return refuse(409, 'not_published', 'This article is a draft: there is nothing to take down.');
		if (record.status === 'unpublished') return show(record, deps);
		const next: StoredArticle = { ...record, status: 'unpublished', pinnedAt: null };
		await store.replace(next, version);
		return show(next, deps);
	});

/** The bytes of a picture that was sent as base64, or null when it is not that. */
const fromBase64 = (text: unknown): Uint8Array<ArrayBuffer> | null =>
	typeof text === 'string' && text && /^[A-Za-z0-9+/]+={0,2}$/.test(text)
		? new Uint8Array(Buffer.from(text, 'base64'))
		: null;

/** So that the description means the same in Markdown: no bold, no link, no end of the brackets. */
const escaped = (text: string) => text.replace(/[\\[\]*_`<>&~]/g, '\\$&');

/** POST /api/blog/articles/{slug}/pictures */
export const addPicture = (request: Request, slug: string, deps: Deps) =>
	call(request, deps, async (store, input) => {
		const found = await find(store, slug);
		if (!found) return notFound();
		const { record, version } = found;
		const sent = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
		const alt = checkLine('alt', sent.alt, MAX_ALT);
		const problems = [...alt.problems];
		for (const field of Object.keys(sent))
			if (!['alt', 'jpeg', 'top'].includes(field))
				problems.push({ field, message: 'Unknown field. A picture has: alt, jpeg, top.' });
		if (sent.top !== undefined && typeof sent.top !== 'boolean')
			problems.push({ field: 'top', message: 'true or false.' });
		const top = sent.top === true;

		const bytes = fromBase64(sent.jpeg);
		const size = bytes && jpegSize(bytes);
		const wrong = (message: string) => problems.push({ field: 'jpeg', message });
		if (!bytes || !size)
			wrong(sent.jpeg ? 'Not a whole JPEG. Send the file as base64, with nothing before it.' : 'Missing.');
		else {
			const { width, height } = size;
			if (bytes.length > MAX_PICTURE_BYTES)
				wrong(`At most ${MAX_PICTURE_BYTES / 1024} KB. This has ${Math.ceil(bytes.length / 1024)}.`);
			const least = top ? 1200 : 600;
			if (width < least || width > 2400) wrong(`From ${least} to 2400 pixels wide. This is ${width}.`);
			if (top && Math.abs(width / height - 1.5) > 0.02)
				wrong(`The article’s picture is 3:2, for example 1200 x 800. This is ${width} x ${height}.`);
		}
		if (!bytes || !size || problems.length) return invalid(problems);

		// Named after what it shows, so the same picture sent twice is one file, and a file never changes.
		const name = `${createHash('sha256').update(bytes).digest('hex').slice(0, 32)}-${size.width}x${size.height}`;
		const src = `/blog/pictures/${name}.jpg` as const;
		await store.addPicture(`${name}.jpg`, bytes);
		const answer = { picture: { src, ...size, alt: alt.text, top, markdown: `![${escaped(alt.text)}](${src})` } };
		if (!top) return json(200, { article: view(record, deps), ...answer });

		const picture = { src, ...size, alt: alt.text };
		let next = record;
		if (!same(record.picture, picture)) {
			next = changed(record, { picture }, deps.now().toISOString());
			await store.replace(next, version);
		}
		return next.status === 'published'
			? show(next, deps, answer)
			: json(200, { article: view(next, deps), ...answer });
	});
