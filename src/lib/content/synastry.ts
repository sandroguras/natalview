import type { CrossAspect } from '$lib/astro/synastry';
import { SYNASTRY_BODIES } from '$lib/astro/synastry';
import type { Locale } from '$lib/i18n/locales';
import { toneOf } from './meanings';

/**
 * One line about each contact between two people's charts, for the closest ones on the pair panel. One file per
 * language in ./synastry: `<a>-<b>` in SYNASTRY_BODIES order (the same body twice too, never two outer planets) →
 * [conjunction, sextile or trine, square or opposition]. The lines never name or address the people: the line above
 * says whose planet is whose, and the two may be the visitor and someone else or two other people.
 */
export type SynastryTexts = Record<string, string[]>;

const files = import.meta.glob<{ default: SynastryTexts }>('./synastry/*.json');

const loaded = new Map<Locale, SynastryTexts>();

/** The lines for a language; English when that language has no file yet. */
export async function loadSynastry(locale: Locale): Promise<SynastryTexts> {
	const load = files[`./synastry/${locale}.json`] ?? files['./synastry/en.json'];
	const texts = (await load()).default;
	loaded.set(locale, texts);
	return texts;
}

/** The lines if they are here already, so a panel can be drawn with them at once; null until then. */
export const loadedSynastry = (locale: Locale): SynastryTexts | null => loaded.get(locale) ?? null;

/** The key for two bodies, whichever chart each is in. */
export function synastryKey(a: CrossAspect['a'], b: CrossAspect['b']): string {
	return SYNASTRY_BODIES.indexOf(a) <= SYNASTRY_BODIES.indexOf(b) ? `${a}-${b}` : `${b}-${a}`;
}

/** The line for one contact; null when there is none. */
export function contactMeaning(texts: SynastryTexts | null, c: Pick<CrossAspect, 'a' | 'b' | 'type'>): string | null {
	return texts?.[synastryKey(c.a, c.b)]?.[toneOf(c.type)] ?? null;
}
