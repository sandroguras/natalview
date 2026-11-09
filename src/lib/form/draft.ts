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
		return typeof v?.date === 'string' && v.settings ? v : null;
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
