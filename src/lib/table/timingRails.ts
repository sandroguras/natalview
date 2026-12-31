export type Side = 'left' | 'right';
const key = 'natalview.timing.rails';

/** Most recently pinned first. A smaller viewport temporarily hides the older panel. */
export function readRails(): Side[] {
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
		if (Array.isArray(saved))
			return [...new Set(saved.filter((s: unknown): s is Side => s === 'left' || s === 'right'))];
	} catch {
		/* Private browsing may block storage. */
	}
	return [];
}

export function changeRails(previous: Side[], side: Side, pin: boolean): Side[] {
	const result = previous.filter((s) => s !== side);
	if (pin) result.unshift(side);
	try {
		localStorage.setItem(key, JSON.stringify(result));
	} catch {
		/* Resizing still works with the in-memory order. */
	}
	return result;
}
