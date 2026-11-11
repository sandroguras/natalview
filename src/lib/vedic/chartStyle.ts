export type ChartStyle = 'north' | 'south';
export type Division = 'd1' | 'd9';

const KEY = 'natal-vedic-style';

/** North Indian unless the visitor picked South once; storage can be missing or blocked, so any failure is the default. */
export function readStyle(storage: Pick<Storage, 'getItem'> | null): ChartStyle {
	try {
		return storage?.getItem(KEY) === 'south' ? 'south' : 'north';
	} catch {
		return 'north';
	}
}

/** Remembers the choice; a blocked or full storage is not worth an error. */
export function saveStyle(style: ChartStyle, storage: Pick<Storage, 'setItem'> | null): void {
	try {
		storage?.setItem(KEY, style);
	} catch {
		/* nothing to do: the choice just will not outlive the visit */
	}
}
