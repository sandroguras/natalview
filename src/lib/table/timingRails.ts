export type Side = 'left' | 'right';
const keys = { pinned: 'natalview.timing.rails', compact: 'natalview.timing.compact' };
type Preference = keyof typeof keys;

/** Capacity tiers are measured by the CSS container in TimingLayout. */
export function visibleRails(priority: Side[], compact: Side[], capacity: number): Side[] {
	if (!capacity) return [];
	const required = 3 - compact.length;
	return priority.slice(0, capacity >= required ? 2 : 1);
}

/** Most recently pinned first. A smaller viewport temporarily hides the older panel. */
export function readRails(preference: Preference = 'pinned', fallback: Side[] = []): Side[] {
	try {
		const raw = localStorage.getItem(keys[preference]);
		if (raw == null) return fallback;
		const saved: unknown = JSON.parse(raw);
		if (Array.isArray(saved))
			return [...new Set(saved.filter((s: unknown): s is Side => s === 'left' || s === 'right'))];
	} catch {
		/* Private browsing may block storage. */
	}
	return fallback;
}

export function changeRails(previous: Side[], side: Side, pin: boolean, preference: Preference = 'pinned'): Side[] {
	const result = previous.filter((s) => s !== side);
	if (pin) result.unshift(side);
	try {
		localStorage.setItem(keys[preference], JSON.stringify(result));
	} catch {
		/* Resizing still works with the in-memory order. */
	}
	return result;
}
