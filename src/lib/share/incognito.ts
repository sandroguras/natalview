/**
 * Incognito sharing: pictures without the birth date, time and place, and no chart link handed over. The choice
 * is remembered in this browser only (one flag, never birth data), so someone who always shares anonymously
 * doesn't tick it every time. Storage may be missing or refuse (private windows, settings): then it is off.
 */
export const INCOGNITO_KEY = 'share-incognito';

type Store = Pick<Storage, 'getItem' | 'setItem'>;

export function readIncognito(store: Store | undefined): boolean {
	try {
		return store?.getItem(INCOGNITO_KEY) === '1';
	} catch {
		return false;
	}
}

export function writeIncognito(store: Store | undefined, on: boolean): void {
	try {
		store?.setItem(INCOGNITO_KEY, on ? '1' : '0');
	} catch {
		// Not remembered; the choice still holds for this visit.
	}
}
