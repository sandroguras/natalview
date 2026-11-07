import { formatDegMin, formatOrb } from '$lib/astro/format';
import { houseOf } from '$lib/astro/chart';
import { BODY_NAMES_EN as BODY_NAMES, SIGN_NAMES_EN as SIGN_NAMES } from '$lib/astro/glyphs';
import type { CrossAspect } from '$lib/astro/synastry';
import type { Chart, HouseSystem, Point } from '$lib/astro/types';
import type { PairTopic } from '$lib/content/pair';
import type { Messages } from '$lib/i18n';
import { formatOffsetSeconds } from '$lib/time/resolve';
import { aiUrl } from './aiLinks';
import type { ExportMeta } from './aiText';

/** The longest ChatGPT link (encoded) we build: a little over what single-chart texts are known to manage. */
export const PAIR_LINK_MAX = 8192;

const HOUSE_LABELS: Record<HouseSystem, string> = {
	placidus: 'Placidus', 'whole-sign': 'Whole Sign', koch: 'Koch', equal: 'Equal', porphyry: 'Porphyry',
	regiomontanus: 'Regiomontanus', campanus: 'Campanus'
};

const where = (lon: number) => `${formatDegMin(lon)} ${SIGN_NAMES[Math.floor((((lon % 360) + 360) % 360) / 30)]}`;
const timeKnownOf = (c: Chart, meta: ExportMeta) => meta.time !== null && c.input.timeKnown;

function prompt(topic: PairTopic, aKnown: boolean, bKnown: boolean, m: Messages): string {
	const lines = [...m.aiPair.intro, '', m.aiPair.focus(m.pairTopics[topic]), m.aiPair.guidelinesTitle, ...m.aiPair.guidelines];
	if (!aKnown) lines.push(m.aiPair.unknownTime('Person A'));
	if (!bKnown) lines.push(m.aiPair.unknownTime('Person B'));
	if (m.ai.answerIn) lines.push(m.ai.answerIn);
	return lines.join('\n');
}

function pointLine(p: Point, other: Chart, otherKnown: boolean, otherName: string): string {
	let s = `${BODY_NAMES[p.id]} ${where(p.lon)}`;
	if (p.house !== null) s += `, house ${p.house}`;
	if (p.retrograde) s += ', retrograde';
	if (otherKnown && other.cusps) s += `, in ${otherName}'s house ${houseOf(p.lon, other.cusps)}`;
	return s;
}

function person(name: 'A' | 'B', c: Chart, meta: ExportMeta, other: Chart, otherKnown: boolean): string[] {
	const known = timeKnownOf(c, meta);
	const sun = c.points.find((p) => p.id === 'sun');
	const born = known
		? `${meta.date} ${meta.time} (${formatOffsetSeconds(meta.offsetSeconds)}, ${meta.tz})`
		: `${meta.date}, time unknown`;
	const otherName = name === 'A' ? 'B' : 'A';
	const out = [
		`PERSON ${name}${sun ? ` (Sun in ${SIGN_NAMES[sun.sign]})` : ''}`,
		`Born: ${born}, ${meta.placeLabel}, ${meta.lat}, ${meta.lon}`,
		...c.points.filter((p) => p.id !== 'asc' && p.id !== 'mc').map((p) => pointLine(p, other, otherKnown, otherName))
	];
	const asc = c.points.find((p) => p.id === 'asc');
	const mc = c.points.find((p) => p.id === 'mc');
	if (asc && mc) out.push(`ASC ${where(asc.lon)} | MC ${where(mc.lon)}`);
	return out;
}

function aspectLine(x: CrossAspect): string {
	return `A ${BODY_NAMES[x.a]} ${x.type} B ${BODY_NAMES[x.b]} (${formatOrb(x.orb)}${x.approx ? ', approximate' : ''})`;
}

function build(
	a: Chart, metaA: ExportMeta, b: Chart, metaB: ExportMeta, cross: CrossAspect[], topic: PairTopic, m: Messages,
	leftOut: number
): string {
	const aKnown = timeKnownOf(a, metaA);
	const bKnown = timeKnownOf(b, metaB);
	const s = a.input.settings;
	const settings = [
		s.zodiac === 'tropical' ? 'tropical zodiac' : 'sidereal zodiac (Lahiri)',
		...((a.houseSystemUsed ?? b.houseSystemUsed) ? [`${HOUSE_LABELS[(a.houseSystemUsed ?? b.houseSystemUsed)!]} houses`] : []),
		`${s.node} node`
	].join(', ');
	const out = [
		prompt(topic, aKnown, bKnown, m),
		'',
		...person('A', a, metaA, b, bKnown),
		'',
		...person('B', b, metaB, a, aKnown),
		'',
		`Settings (both): ${settings}`,
		'',
		"ASPECTS BETWEEN THE CHARTS (Person A's body first, orb)",
		...cross.map(aspectLine)
	];
	if (leftOut > 0) out.push(`(${leftOut} wider aspects left out; copy the full text for all)`);
	return out.join('\n') + '\n';
}

/** The text copied for an AI chat about two charts: prompt (visitor's language), then the data in English. Never cut. */
export function buildPairAiText(
	a: Chart, metaA: ExportMeta, b: Chart, metaB: ExportMeta, cross: CrossAspect[], topic: PairTopic, m: Messages
): string {
	return build(a, metaA, b, metaB, cross, topic, m, 0);
}

/**
 * The same text for a `?q=` link: when the encoded ChatGPT link would pass PAIR_LINK_MAX, the widest
 * cross-aspects are dropped one by one (and counted in a closing line) until it fits.
 */
export function pairLinkText(
	a: Chart, metaA: ExportMeta, b: Chart, metaB: ExportMeta, cross: CrossAspect[], topic: PairTopic, m: Messages
): string {
	const sorted = [...cross].sort((x, y) => x.orb - y.orb);
	const fits = (n: number) => {
		const text = build(a, metaA, b, metaB, sorted.slice(0, sorted.length - n), topic, m, n);
		return aiUrl('chatgpt', text).length <= PAIR_LINK_MAX ? text : null;
	};
	const whole = fits(0);
	if (whole) return whole;
	// The longest text still fitting: binary search on how many of the widest aspects go (length only falls as n grows).
	let lo = 1;
	let hi = sorted.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (fits(mid)) hi = mid;
		else lo = mid + 1;
	}
	return fits(lo) ?? build(a, metaA, b, metaB, [], topic, m, sorted.length);
}

export const pairTxtFilename = (metaA: ExportMeta, metaB: ExportMeta) => `natal-pair-${metaA.date}-${metaB.date}.txt`;
