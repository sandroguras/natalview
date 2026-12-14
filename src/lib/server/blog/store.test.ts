import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoredArticle } from './record';
import { Conflict, blobStore, folderStore, storeFrom } from './store';

const RECORD: StoredArticle = {
	slug: 'moon-signs',
	title: 'Moon',
	description: 'Moon.',
	body: 'Text.',
	tags: ['Vedic'],
	language: 'en',
	pinned: false,
	status: 'draft',
	minutes: 1,
	picture: null,
	pinnedAt: null,
	created: '2026-12-01T10:00:00.000Z',
	published: null,
	updated: null,
	previewToken: 'secret'
};

const blob = vi.hoisted(() => ({ get: vi.fn(), list: vi.fn(), put: vi.fn() }));
const Changed = vi.hoisted(() => class extends Error {});
vi.mock('@vercel/blob', () => ({ ...blob, BlobPreconditionFailedError: Changed }));

describe('folderStore', () => {
	let dir: string;
	beforeEach(() => (dir = mkdtempSync(join(tmpdir(), 'blog-'))));
	afterEach(() => rmSync(dir, { recursive: true }));

	it('is empty at first, and keeps what it is given', async () => {
		const store = folderStore(dir);
		expect(await store.articles()).toEqual([]);
		expect(await store.read('moon-signs')).toBeNull();
		expect(await store.create(RECORD)).toBe(true);
		expect((await store.read('moon-signs'))?.record).toEqual(RECORD);
		expect(await store.articles()).toEqual([RECORD]);
	});
	it('makes one article of two sent at the same moment', async () => {
		const store = folderStore(dir);
		const made = await Promise.all([store.create(RECORD), store.create({ ...RECORD, title: 'Other' })]);
		expect(made.toSorted()).toEqual([false, true]);
	});
	it('writes over the version that was read, never over a newer one', async () => {
		const store = folderStore(dir);
		await store.create(RECORD);
		const { version } = (await store.read('moon-signs'))!;
		await store.replace({ ...RECORD, title: 'Second' }, version);
		await expect(store.replace({ ...RECORD, title: 'Third' }, version)).rejects.toThrow(Conflict);
		expect((await store.read('moon-signs'))?.record.title).toBe('Second');
		expect(readdirSync(join(dir, 'articles'))).toEqual(['moon-signs.json']);
	});
	it('fails when it can’t read, instead of saying there is nothing', async () => {
		writeFileSync(join(dir, 'articles'), 'a file where the folder should be');
		await expect(folderStore(dir).articles()).rejects.toThrow();
		await expect(folderStore(dir).read('moon-signs')).rejects.toThrow();
	});
	it('keeps pictures', async () => {
		const store = folderStore(dir);
		expect(await store.picture('x.jpg')).toBeNull();
		await store.addPicture('x.jpg', new Uint8Array([1, 2]));
		expect(await store.picture('x.jpg')).toEqual(new Uint8Array([1, 2]));
	});
});

describe('blobStore', () => {
	const found = (record: StoredArticle) => ({
		statusCode: 200,
		stream: new Response(JSON.stringify(record)).body,
		blob: { etag: '"1"' }
	});
	beforeEach(() => {
		for (const mock of Object.values(blob)) mock.mockReset();
	});

	it('reads every page of the list, past the cache of the store', async () => {
		blob.list
			.mockResolvedValueOnce({ blobs: [{ pathname: 'preview/articles/a.json' }], hasMore: true, cursor: 'c' })
			.mockResolvedValueOnce({ blobs: [{ pathname: 'preview/articles/b.json' }], hasMore: false });
		blob.get.mockImplementation(async (path: string) => found({ ...RECORD, slug: path.slice(17, 18) }));
		expect((await blobStore('preview').articles()).map((r) => r.slug)).toEqual(['a', 'b']);
		expect(blob.list).toHaveBeenLastCalledWith({ prefix: 'preview/articles/', cursor: 'c' });
		expect(blob.get).toHaveBeenCalledWith('preview/articles/a.json', { access: 'private', useCache: false });
	});
	it('creates without writing over, and tells an address in use from a failure', async () => {
		const store = blobStore('production');
		blob.put.mockResolvedValueOnce({});
		expect(await store.create(RECORD)).toBe(true);
		expect(blob.put.mock.calls[0][2]).toMatchObject({ access: 'private', allowOverwrite: false });

		blob.put.mockRejectedValue(new Error('no'));
		blob.get.mockResolvedValueOnce(found(RECORD));
		expect(await store.create(RECORD)).toBe(false);
		blob.get.mockResolvedValueOnce(null);
		await expect(store.create(RECORD)).rejects.toThrow('no');
	});
	it('replaces only the version that was read', async () => {
		blob.put.mockResolvedValueOnce({});
		await blobStore('production').replace(RECORD, '"1"');
		expect(blob.put.mock.calls[0][2]).toMatchObject({ ifMatch: '"1"' });
		blob.put.mockRejectedValueOnce(new Changed());
		await expect(blobStore('production').replace(RECORD, '"1"')).rejects.toThrow(Conflict);
		blob.put.mockRejectedValueOnce(new Error('down'));
		await expect(blobStore('production').replace(RECORD, '"1"')).rejects.toThrow('down');
	});
});

describe('storeFrom', () => {
	it('is there only when the environment names one', () => {
		expect(storeFrom({})).toBeNull();
		expect(storeFrom({ VERCEL_ENV: 'production' })).toBeNull();
		expect(storeFrom({ BLOB_STORE_ID: 'store_x' })).not.toBeNull();
		expect(storeFrom({ BLOG_STORE_DIR: '/nowhere' })).not.toBeNull();
	});
});
