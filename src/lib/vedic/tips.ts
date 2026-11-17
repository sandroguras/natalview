import type { Locale } from '$lib/i18n/locales';
import type { GrahaId, PointId, VedicPoint } from './types';

/** The seven planets that have a sign of strength and of weakness (Rahu and Ketu are left out, as most schools do). */
export type Planet = Exclude<GrahaId, 'rahu' | 'ketu'>;
export type Dignity = 'exalted' | 'own' | 'debilitated';

/**
 * The Vedic table's own texts, one file per language in ./texts: what each point means in each sidereal sign, what
 * each graha means in each house (whole sign), and a line for a planet in its sign of strength, its own sign or its
 * sign of weakness. Written for Jyotish, apart from the home page's Western texts.
 */
export interface VedicTexts {
	/** Index 0 is Aries. */
	signs: Record<PointId, string[]>;
	/** Index 0 is the 1st house. The lagna is the 1st house itself, so it has none. */
	houses: Record<GrahaId, string[]>;
	dignity: Record<Dignity, Record<Planet, string>>;
}

const files = import.meta.glob<{ default: VedicTexts }>('./texts/*.json');

/** The Vedic texts for a language; English when that language has no file yet. */
export async function loadVedicTexts(locale: Locale): Promise<VedicTexts> {
	const load = files[`./texts/${locale}.json`] ?? files['./texts/en.json'];
	return (await load()).default;
}

/** Signs 0 (Aries) to 11 (Pisces). */
const EXALTED: Record<Planet, number> = { sun: 0, moon: 1, mars: 9, mercury: 5, jupiter: 3, venus: 11, saturn: 6 };
const OWN: Record<Planet, number[]> = { sun: [4], moon: [3], mars: [0, 7], mercury: [2, 5], jupiter: [8, 11], venus: [1, 6], saturn: [9, 10] };

/**
 * A planet's strength in a sign. Exaltation counts before rulership: Mercury in Virgo, which it both rules and is
 * exalted in, is read as exalted. The sign of weakness is the one opposite exaltation.
 */
export function dignityOf(id: PointId, sign: number): Dignity | null {
	if (!(id in EXALTED)) return null;
	const p = id as Planet;
	if (EXALTED[p] === sign) return 'exalted';
	if (OWN[p].includes(sign)) return 'own';
	if ((EXALTED[p] + 6) % 12 === sign) return 'debilitated';
	return null;
}

/**
 * What a point's tooltip says: its sign's text with the strength line after it, and its house's text. A point that
 * may be in either of two signs that day gets no sign text rather than a guess. `skipHouse` leaves out the house
 * text (the Moon's, when the houses are counted from the Moon and it is always in the 1st). Null when there is
 * nothing to say.
 */
export function vedicTipTexts(texts: VedicTexts, p: VedicPoint, skipHouse = false): { sign: string | null; house: string | null } | null {
	const s = p.signs.length === 1 ? p.signs[0] : null;
	const d = s === null ? null : dignityOf(p.id, s);
	const line = d ? texts.dignity[d][p.id as Planet] : null;
	const text = s === null ? null : (texts.signs[p.id]?.[s] ?? null);
	// Chinese and Japanese put no space after a full stop.
	const sign = text && line ? text + (/[。！？]$/.test(text) ? '' : ' ') + line : text || line;
	const house = p.id === 'lagna' || p.house === null || skipHouse ? null : (texts.houses[p.id]?.[p.house - 1] ?? null);
	return sign || house ? { sign, house } : null;
}
