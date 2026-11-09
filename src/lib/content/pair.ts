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

/** How the two people are named on screen: by their Sun signs, never "A" and "B". */
export interface PairLabels {
	a: string;
	b: string;
	pair: string;
}

const sunSign = (c: Chart) => c.points.find((p) => p.id === 'sun')?.sign ?? 0;

/** One person's name: their Sun sign, numbered (1 or 2) when the other person's Sun is in the same sign. */
export function signLabel(sign: number, other: number | null, n: 1 | 2, m: Messages): string {
	return sign === other ? m.pair.numbered(m.signs[sign], n) : m.signs[sign];
}

/** "Virgo" and "Gemini"; "Gemini 1" and "Gemini 2" when both Suns are in the same sign. */
export function pairLabels(a: Chart, b: Chart, m: Messages): PairLabels {
	const sa = sunSign(a);
	const sb = sunSign(b);
	const la = signLabel(sa, sb, 1, m);
	const lb = signLabel(sb, sa, 2, m);
	return { a: la, b: lb, pair: m.pair.and(la, lb) };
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

/** One contact as a phrase — bodies, signs and the aspect; no orb, which reads as noise in prose. */
export function contactText(c: CrossAspect, labels: PairLabels, m: Messages): string {
	return m.pair.contact(labels.a, m.bodies[c.a], m.aspects[c.type], labels.b, m.bodies[c.b]);
}

/** Counts of harmonious, tense and conjunction contacts, then the closest ones for the topic. */
export function pairSummary(cross: CrossAspect[], topic: PairTopic, labels: PairLabels, m: Messages): string {
	if (cross.length === 0) return m.pair.noContacts;
	const count = (...types: CrossAspect['type'][]) => cross.filter((c) => types.includes(c.type)).length;
	const counts = m.pair.counts(cross.length, count('trine', 'sextile'), count('square', 'opposition'), count('conjunction'));
	const list = closestContacts(cross, topic).map((c) => contactText(c, labels, m)).join('; ');
	return `${counts} ${m.pair.closest(list)}`;
}
