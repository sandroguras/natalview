import type { CrossAspect } from '$lib/astro/synastry';
import type { BodyId, Chart } from '$lib/astro/types';
import type { Messages } from '$lib/i18n';

export type PairTopic = 'love' | 'friendship' | 'work';
export const PAIR_TOPICS: PairTopic[] = ['love', 'friendship', 'work'];

/** The bodies that matter most for each kind of question; the summary favours contacts that touch them. */
export const TOPIC_BODIES: Record<PairTopic, BodyId[]> = {
	love: ['sun', 'moon', 'venus', 'mars', 'asc'],
	friendship: ['sun', 'moon', 'mercury', 'venus', 'jupiter'],
	work: ['sun', 'mercury', 'mars', 'jupiter', 'saturn', 'mc']
};

/**
 * How the two people are named on screen: by their Sun signs, never "A" and "B", with the name of a person saved in
 * My people after it ("Taurus (You)", "Gemini (Tanya)"). `whoA` / `whoB` are the short forms for running text: the
 * name alone when there is one, else the sign; null for the visitor's own chart, which running text calls "your".
 */
export interface PairLabels {
	a: string;
	b: string;
	pair: string;
	whoA: string | null;
	whoB: string | null;
}

/** The two people's names from My people ("You" for the visitor's own chart), or null for someone not saved. */
export interface PairNames {
	a: string | null;
	b: string | null;
}

const sunSign = (c: Chart) => c.points.find((p) => p.id === 'sun')?.sign ?? 0;

/** One person's name: their Sun sign, numbered (1 or 2) when the other person's Sun is in the same sign. */
export function signLabel(sign: number, other: number | null, n: 1 | 2, m: Messages): string {
	return sign === other ? m.pair.numbered(m.signs[sign], n) : m.signs[sign];
}

/** The two names as shown: two people saved under the same name are numbered ("Anna 1", "Anna 2"). */
export function distinctNames(names: PairNames | null | undefined, m: Messages): PairNames {
	const a = names?.a ?? null;
	const b = names?.b ?? null;
	return a && b && a === b ? { a: m.pair.numbered(a, 1), b: m.pair.numbered(b, 2) } : { a, b };
}

/**
 * "Virgo" and "Gemini"; "Gemini 1" and "Gemini 2" when both Suns are in the same sign; with saved names,
 * "Virgo (You)" and "Gemini (Tanya)" (two people saved under the same name are numbered too).
 */
export function pairLabels(a: Chart, b: Chart, m: Messages, names?: PairNames | null): PairLabels {
	const sa = sunSign(a);
	const sb = sunSign(b);
	const la = signLabel(sa, sb, 1, m);
	const lb = signLabel(sb, sa, 2, m);
	const { a: na, b: nb } = distinctNames(names, m);
	const fa = na ? m.pair.named(la, na) : la;
	const fb = nb ? m.pair.named(lb, nb) : lb;
	// In running text a saved name stands alone. The visitor's own chart is null there: each language says "your
	// Venus" its own way (m.pair.contact), since "You's Venus" or "Venus de Tú" don't work.
	const short = (name: string | null, sign: string) => (name === m.people.you ? null : (name ?? sign));
	return { a: fa, b: fb, pair: m.pair.and(fa, fb), whoA: short(na, la), whoB: short(nb, lb) };
}

/** Contacts that touch the topic's key bodies, tightest first; filled with the closest others when fewer than n. */
export function closestContacts(cross: CrossAspect[], topic: PairTopic, n = 3): CrossAspect[] {
	const key = TOPIC_BODIES[topic];
	const sorted = [...cross].sort((x, y) => x.orb - y.orb);
	const touches = (c: CrossAspect) => key.includes(c.a) || key.includes(c.b);
	const picked = sorted.filter(touches).slice(0, n);
	if (picked.length < n) picked.push(...sorted.filter((c) => !picked.includes(c)).slice(0, n - picked.length));
	return picked.sort((x, y) => x.orb - y.orb);
}

/**
 * One contact as a phrase — bodies, signs and the aspect; no orb, which reads as noise in prose. `full`: the angles by
 * name ("Ascendant") rather than "ASC", as the lines under the closest contacts write them.
 */
export function contactText(c: CrossAspect, labels: PairLabels, m: Messages, full = false): string {
	const name = (id: CrossAspect['a']) => (full && (id === 'asc' || id === 'mc') ? m.pair.angles[id] : m.bodies[id]);
	return m.pair.contact(labels.whoA, name(c.a), m.aspects[c.type], labels.whoB, name(c.b));
}

/** How many contacts there are: all, harmonious, tense, conjunctions; or that there are none. */
export function pairCounts(cross: CrossAspect[], m: Messages): string {
	if (cross.length === 0) return m.pair.noContacts;
	const count = (...types: CrossAspect['type'][]) => cross.filter((c) => types.includes(c.type)).length;
	return m.pair.counts(cross.length, count('trine', 'sextile'), count('square', 'opposition'), count('conjunction'));
}
