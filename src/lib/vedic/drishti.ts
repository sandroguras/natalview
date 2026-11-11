import { GRAHA_ORDER, type GrahaId } from './types';

export interface Drishti { from: GrahaId; to: GrahaId; count: 3 | 4 | 5 | 7 | 8 | 9 | 10 }

/** Counts each graha aspects, besides the 7th every one has. The nodes do not aspect. */
const EXTRA: Partial<Record<GrahaId, Drishti['count'][]>> = {
	mars: [4, 8], jupiter: [5, 9], saturn: [3, 10]
};

/** Sign-based aspects: `from` sees `to` when `to`'s sign is the count-th from its own sign (own sign = 1). */
export function findDrishti(signs: Partial<Record<GrahaId, number>>): Drishti[] {
	const out: Drishti[] = [];
	for (const from of GRAHA_ORDER) {
		if (from === 'rahu' || from === 'ketu') continue;
		const fromSign = signs[from];
		if (fromSign === undefined) continue;
		const counts: Drishti['count'][] = [7, ...(EXTRA[from] ?? [])];
		for (const to of GRAHA_ORDER) {
			const toSign = signs[to];
			if (to === from || toSign === undefined) continue;
			const n = (((toSign - fromSign) % 12) + 12) % 12 + 1;
			for (const count of counts) if (count === n) out.push({ from, to, count });
		}
	}
	return out;
}
