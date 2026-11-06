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
