import { parseAdvanced } from '$lib/astro/advanced';
import type { HomeTab, PairStep } from './homeTabs';
import type { BirthFormValue } from './types';

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;
const KEY = 'natal-form-draft';

/** Keeps what was typed in the form for the page in the other language (this tab only, read once). */
export function saveDraft(form: BirthFormValue, storage: Storage): void {
	if (!form.date && !form.place) return;
	try {
		storage.setItem(KEY, JSON.stringify(form));
	} catch {
		// Storage blocked: the form simply starts empty in the other language.
	}
}

/** The form typed on the previous page, once; null when there is none or it cannot be read. */
export function takeDraft(storage: Storage): BirthFormValue | null {
	try {
		const raw = storage.getItem(KEY);
		storage.removeItem(KEY);
		if (!raw) return null;
		const v = JSON.parse(raw) as BirthFormValue;
		if (typeof v?.date !== 'string' || !v.settings) return null;
		if (v.settings.advanced !== undefined) v.settings.advanced = parseAdvanced(v.settings.advanced);
		return v;
	} catch {
		return null;
	}
}

/** The Western page's settings handed over with the visitor's own chart, if they belong to this birth. */
export function carriedSettings(date: string) {
	try {
		const draft = takeDraft(sessionStorage);
		return draft && draft.date === date ? draft.settings : null;
	} catch {
		return null;
	}
}

/** The home screen's tab, step and second person, carried over a language switch beside the form itself. */
export interface HomeDraft {
	tab: HomeTab;
	step: PairStep;
	b: BirthFormValue | null;
}
const HOME_KEY = 'natal-home-draft';

export function saveHomeDraft(d: HomeDraft, storage: Storage): void {
	try {
		storage.setItem(HOME_KEY, JSON.stringify(d));
	} catch {
		// Storage blocked: the page opens on its first tab.
	}
}

/** The previous page's tab, step and second person, once; null when there are none or they cannot be read. */
export function takeHomeDraft(storage: Storage): HomeDraft | null {
	try {
		const raw = storage.getItem(HOME_KEY);
		storage.removeItem(HOME_KEY);
		if (!raw) return null;
		const d = JSON.parse(raw) as HomeDraft;
		const okB = d?.b === null || (typeof d?.b?.date === 'string' && !!d.b.settings);
		return (d.tab === 'single' || d.tab === 'pair') && (d.step === 1 || d.step === 2) && okB ? d : null;
	} catch {
		return null;
	}
}

const OWN_KEY = 'natal-own-chart';

/**
 * A link's part after '#' in one spelling: the browser reports it percent-encoded (a place like Wrocław comes back
 * as wroc%C5%82aw), while the link was written with the letters themselves.
 */
function sameFragment(mark: string | null, hash: string): boolean {
	const plain = (f: string) => {
		try {
			return decodeURIComponent(f);
		} catch {
			return f;
		}
	};
	const fragment = hash.replace(/^#/, '');
	return !!fragment && mark !== null && plain(mark) === plain(fragment);
}

/**
 * Before the visitor's own chart moves between the Western and Vedic pages: its link (the part after '#') is
 * the address of the next page, and this note tells that page the chart is the visitor's, not one shared with
 * them. Kept in this tab only, read once.
 */
export function markOwnChart(fragment: string, storage: Storage): void {
	try {
		storage.setItem(OWN_KEY, fragment);
	} catch {
		// Storage blocked: the next page shows the chart as a shared one, which still works.
	}
}

/** Whether the chart in this address is the one marked as the visitor's own; the note is forgotten either way. */
export function takeOwnChart(hash: string, storage: Storage): boolean {
	try {
		const mark = storage.getItem(OWN_KEY);
		storage.removeItem(OWN_KEY);
		return sameFragment(mark, hash);
	} catch {
		return false;
	}
}

const PAIR_NEXT_KEY = 'natal-pair-next';

/**
 * Match pressed over a Vedic chart: the home page opens that chart (its link is the part after '#') and then the
 * form for the second person. Kept in this tab only, read once.
 */
export function markPairNext(fragment: string, storage: Storage): void {
	try {
		storage.setItem(PAIR_NEXT_KEY, fragment);
	} catch {
		// Storage blocked: the home page just shows the chart.
	}
}

/** Whether the second person's form should follow the chart in this address; the note is forgotten either way. */
export function takePairNext(hash: string, storage: Storage): boolean {
	try {
		const mark = storage.getItem(PAIR_NEXT_KEY);
		storage.removeItem(PAIR_NEXT_KEY);
		return sameFragment(mark, hash);
	} catch {
		return false;
	}
}

/** In the browser: markPairNext for a link to the home page. */
export function markPairNextLink(href: string): void {
	try {
		markPairNext(href.split('#')[1] ?? '', sessionStorage);
	} catch {}
}

/** In the browser: takePairNext for this page's address. */
export function takePairNextLink(): boolean {
	try {
		return takePairNext(location.hash, sessionStorage);
	} catch {
		return false;
	}
}

/** In the browser: marks the chart in a link to the other page as the visitor's own (sessionStorage can throw). */
export function markOwnLink(href: string): void {
	try {
		markOwnChart(href.split('#')[1] ?? '', sessionStorage);
	} catch {
		// No storage: the next page shows the chart as shared.
	}
}

/** In the browser: whether the chart in this page's address was marked as the visitor's own; read once. */
export function takeOwnLink(): boolean {
	try {
		return takeOwnChart(location.hash, sessionStorage);
	} catch {
		return false;
	}
}

const BUILT_KEY = 'natal-built';
const BUILT_KEEP = 30;

/**
 * One chart on one page: the birth and the settings that change the drawing. A place from the list is known by
 * its id (a link brings its coordinates back from the place data, which may differ a little from the search's);
 * a place typed as coordinates, by those.
 */
const builtId = (page: 'home' | 'vedic', f: BirthFormValue) =>
	JSON.stringify([
		page,
		f.date,
		f.time,
		f.place?.id || [f.place?.lat, f.place?.lon],
		f.offsetOverrideMinutes ?? null,
		f.settings
	]);

function builtList(storage: Storage): string[] {
	try {
		const list = JSON.parse(storage.getItem(BUILT_KEY) ?? '[]');
		return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
	} catch {
		return [];
	}
}

/**
 * The chart has been built on this page in this tab: going back to it from the other page shows it finished
 * instead of playing the build again. Only the latest few are kept.
 */
export function markBuilt(page: 'home' | 'vedic', f: BirthFormValue, storage: Storage): void {
	const id = builtId(page, f);
	try {
		const list = builtList(storage).filter((x) => x !== id);
		list.push(id);
		storage.setItem(BUILT_KEY, JSON.stringify(list.slice(-BUILT_KEEP)));
	} catch {
		// No storage: the build simply plays again next time.
	}
}

/** Whether this chart was already built on this page in this tab. */
export function wasBuilt(page: 'home' | 'vedic', f: BirthFormValue, storage: Storage): boolean {
	return builtList(storage).includes(builtId(page, f));
}

/** In the browser: markBuilt in this tab's storage (sessionStorage itself can throw). */
export function markBuiltHere(page: 'home' | 'vedic', f: BirthFormValue): void {
	try {
		markBuilt(page, f, sessionStorage);
	} catch {}
}

/** In the browser: wasBuilt in this tab's storage. */
export function wasBuiltHere(page: 'home' | 'vedic', f: BirthFormValue): boolean {
	try {
		return wasBuilt(page, f, sessionStorage);
	} catch {
		return false;
	}
}
