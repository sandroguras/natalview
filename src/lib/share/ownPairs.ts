import { takeOwnChart } from '$lib/form/draft';

/**
 * The pairs the visitor made in this tab. While a pair is on screen the address holds its link, so after a reload,
 * a language switch or Back it reads just like a link someone sent; this list tells the two apart. Kept in this
 * tab's session storage only, and read without being used up.
 */

/**
 * Whose pair it is: the visitor's own, a second person the visitor added to a chart shared with them (the pair is
 * theirs, the first chart still someone else's), or a pair link shared with them.
 */
export type PairOrigin = 'own' | 'added' | 'shared';
type Made = Exclude<PairOrigin, 'shared'>;

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;
const KEY = 'natal-own-pairs';
const KEEP = 30;

/** A link's part after '#' in one spelling: the browser reports letters beyond ASCII percent-encoded. */
const plain = (fragment: string) => decodeURIComponent(fragment.replace(/^#/, ''));

function readList(storage: Storage): [fragment: string, origin: Made][] {
	try {
		const list: unknown = JSON.parse(storage.getItem(KEY) ?? '[]');
		return Array.isArray(list)
			? list.filter((x) => Array.isArray(x) && typeof x[0] === 'string' && (x[1] === 'own' || x[1] === 'added'))
			: [];
	} catch {
		return [];
	}
}

/** Remembers a pair made here by its link (the part after '#'). Only the latest few are kept. */
export function markOwnPair(fragment: string, origin: Made, storage: Storage): void {
	try {
		const id = plain(fragment);
		const list = readList(storage).filter(([f]) => f !== id);
		list.push([id, origin]);
		storage.setItem(KEY, JSON.stringify(list.slice(-KEEP)));
	} catch {
		// Storage blocked: after a reload the pair shows as a shared one, which still works.
	}
}

/**
 * Whose pair the address holds. A pair carried over from the visitor's map for two comes with the one-use note
 * (takeOwnChart), used up here and kept in the list instead.
 */
export function pairOrigin(hash: string, storage: Storage): PairOrigin {
	if (takeOwnChart(hash, storage)) {
		markOwnPair(hash, 'own', storage);
		return 'own';
	}
	try {
		const id = plain(hash);
		return readList(storage).find(([f]) => f === id)?.[1] ?? 'shared';
	} catch {
		return 'shared';
	}
}

/** In the browser: markOwnPair in this tab's storage (sessionStorage itself can throw). */
export function markOwnPairHere(fragment: string, origin: Made): void {
	try {
		markOwnPair(fragment, origin, sessionStorage);
	} catch {}
}

/** In the browser: pairOrigin for this page's address. */
export function pairOriginHere(): PairOrigin {
	try {
		return pairOrigin(location.hash, sessionStorage);
	} catch {
		return 'shared';
	}
}
