// Where articles from the API live. Two kinds of store: a folder (tests, work on this computer) and Vercel Blob (the
// site). scripts/blog-snapshot.mjs runs this file too, in plain Node: so full file names in the imports, no aliases.
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { BlobPreconditionFailedError, get, list, put } from '@vercel/blob';
import type { StoredArticle } from './record.ts';

export interface Versioned {
	record: StoredArticle;
	/** Changes with every write. */
	version: string;
}

/** Someone else changed the article between reading it and writing it. */
export class Conflict extends Error {}

/** Anything that fails throws: "not there" is only ever said by a store that answered. */
export interface BlogStore {
	/** Every article, drafts too. */
	articles(): Promise<StoredArticle[]>;
	read(slug: string): Promise<Versioned | null>;
	/** False when the address has an article already. */
	create(record: StoredArticle): Promise<boolean>;
	/** Throws a `Conflict` when the article changed since `version` was read. */
	replace(record: StoredArticle, version: string): Promise<void>;
	picture(name: string): Promise<Uint8Array<ArrayBuffer> | null>;
	addPicture(name: string, bytes: Uint8Array<ArrayBuffer>): Promise<void>;
}

const write = (record: StoredArticle) => JSON.stringify(record, null, '\t');
const hash = (text: string) => createHash('sha256').update(text).digest('hex');
const missing = (err: unknown) => (err as { code?: string } | null)?.code === 'ENOENT';

export function folderStore(dir: string): BlogStore {
	const file = (slug: string) => join(dir, 'articles', `${slug}.json`);
	const load = async (path: string) => {
		try {
			return await readFile(path);
		} catch (err) {
			if (missing(err)) return null;
			throw err;
		}
	};
	const store: BlogStore = {
		async articles() {
			let names: string[];
			try {
				names = await readdir(join(dir, 'articles'));
			} catch (err) {
				if (missing(err)) return [];
				throw err;
			}
			const found = await Promise.all(
				names.filter((n) => n.endsWith('.json')).map((n) => store.read(n.slice(0, -5)))
			);
			return found.flatMap((v) => (v ? [v.record] : []));
		},
		async read(slug) {
			const text = (await load(file(slug)))?.toString('utf8');
			return text === undefined ? null : { record: JSON.parse(text) as StoredArticle, version: hash(text) };
		},
		async create(record) {
			await mkdir(join(dir, 'articles'), { recursive: true });
			try {
				await writeFile(file(record.slug), write(record), { flag: 'wx' });
				return true;
			} catch (err) {
				if ((err as { code?: string }).code === 'EEXIST') return false;
				throw err;
			}
		},
		async replace(record, version) {
			if ((await store.read(record.slug))?.version !== version) throw new Conflict();
			const next = `${file(record.slug)}.${randomUUID()}`;
			await writeFile(next, write(record));
			await rename(next, file(record.slug));
		},
		async picture(name) {
			const bytes = await load(join(dir, 'pictures', name));
			return bytes && new Uint8Array(bytes);
		},
		async addPicture(name, bytes) {
			await mkdir(join(dir, 'pictures'), { recursive: true });
			await writeFile(join(dir, 'pictures', name), bytes);
		}
	};
	return store;
}

/** A private Vercel Blob store. `prefix` keeps the live site's articles apart from those of previews. */
export function blobStore(prefix: string): BlogStore {
	const file = (slug: string) => `${prefix}/articles/${slug}.json`;
	const access = 'private' as const;
	/** Past the store's own cache, which may show the version before for up to a minute. */
	const load = async (path: string) => {
		const found = await get(path, { access, useCache: false });
		if (!found) return null;
		if (found.statusCode !== 200) throw new Error(`blob: ${found.statusCode}`);
		return { bytes: new Uint8Array(await new Response(found.stream).arrayBuffer()), version: found.blob.etag };
	};
	const read = async (path: string): Promise<Versioned | null> => {
		const found = await load(path);
		return (
			found && {
				record: JSON.parse(new TextDecoder().decode(found.bytes)) as StoredArticle,
				version: found.version
			}
		);
	};
	return {
		async articles() {
			const paths: string[] = [];
			let cursor: string | undefined;
			do {
				const page = await list({ prefix: `${prefix}/articles/`, cursor });
				paths.push(...page.blobs.map((b) => b.pathname));
				cursor = page.hasMore ? page.cursor : undefined;
			} while (cursor);
			const found = await Promise.all(paths.map(read));
			return found.flatMap((v) => (v ? [v.record] : []));
		},
		read: (slug) => read(file(slug)),
		async create(record) {
			try {
				await put(file(record.slug), write(record), {
					access,
					contentType: 'application/json',
					allowOverwrite: false
				});
				return true;
			} catch (err) {
				// The store says "exists already" only in words, so look.
				if (await read(file(record.slug))) return false;
				throw err;
			}
		},
		async replace(record, version) {
			try {
				await put(file(record.slug), write(record), {
					access,
					contentType: 'application/json',
					allowOverwrite: true,
					ifMatch: version
				});
			} catch (err) {
				throw err instanceof BlobPreconditionFailedError ? new Conflict() : err;
			}
		},
		picture: async (name) => (await load(`${prefix}/pictures/${name}`))?.bytes ?? null,
		async addPicture(name, bytes) {
			// The name is made from the bytes, so writing it again changes nothing.
			await put(`${prefix}/pictures/${name}`, Buffer.from(bytes), {
				access,
				contentType: 'image/jpeg',
				allowOverwrite: true
			});
		}
	};
}

/**
 * The store the environment names, or null when there is none: then the blog has only the articles in the code.
 * `BLOG_STORE_DIR` is for work on this computer. Vercel sets the other two when a Blob store is connected.
 */
export function storeFrom(env: Record<string, string | undefined>): BlogStore | null {
	if (env.BLOG_STORE_DIR) return folderStore(env.BLOG_STORE_DIR);
	if (env.BLOB_STORE_ID || env.BLOB_READ_WRITE_TOKEN) return blobStore(env.VERCEL_ENV ?? 'development');
	return null;
}
