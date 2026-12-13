import { formatOrb } from '$lib/astro/format';
import { houseOf } from '$lib/astro/chart';
import { BODY_NAMES_EN as BODY_NAMES, SIGN_NAMES_EN as SIGN_NAMES } from '$lib/astro/glyphs';
import type { CrossAspect } from '$lib/astro/synastry';
import type { Chart, Point } from '$lib/astro/types';
import type { PairTopic } from '$lib/content/pair';
import type { Messages } from '$lib/i18n';
import { bornText, settingsText, timeKnownOf, where, type ExportMeta } from './aiText';

function prompt(topic: PairTopic, aKnown: boolean, bKnown: boolean, m: Messages): string {
	const lines = [
		...m.aiPair.intro,
		'',
		m.aiPair.focus(m.pairTopics[topic]),
		m.aiPair.guidelinesTitle,
		...m.aiPair.guidelines
	];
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
	const otherName = name === 'A' ? 'B' : 'A';
	const out = [
		`PERSON ${name}${sun ? ` (Sun in ${SIGN_NAMES[sun.sign]})` : ''}`,
		`Born: ${bornText(meta, known)}, ${meta.placeLabel}, ${meta.lat}, ${meta.lon}`,
		...c.points
			.filter((p) => p.id !== 'asc' && p.id !== 'mc')
			.map((p) => pointLine(p, other, otherKnown, otherName))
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
	a: Chart,
	metaA: ExportMeta,
	b: Chart,
	metaB: ExportMeta,
	cross: CrossAspect[],
	topic: PairTopic,
	m: Messages,
	leftOut: number
): string {
	const aKnown = timeKnownOf(a, metaA);
	const bKnown = timeKnownOf(b, metaB);
	const out = [
		prompt(topic, aKnown, bKnown, m),
		'',
		...person('A', a, metaA, b, bKnown),
		'',
		...person('B', b, metaB, a, aKnown),
		'',
		`Settings (both): ${settingsText(a.input.settings, a.houseSystemUsed ?? b.houseSystemUsed)}`,
		'',
		"ASPECTS BETWEEN THE CHARTS (Person A's body first, orb)",
		...cross.map(aspectLine)
	];
	if (leftOut > 0) out.push(`(${leftOut} wider aspects left out; copy the full text for all)`);
	return out.join('\n') + '\n';
}

/** The text copied for an AI chat about two charts: prompt (visitor's language), then the data in English. Never cut. */
export function buildPairAiText(
	a: Chart,
	metaA: ExportMeta,
	b: Chart,
	metaB: ExportMeta,
	cross: CrossAspect[],
	topic: PairTopic,
	m: Messages
): string {
	return build(a, metaA, b, metaB, cross, topic, m, 0);
}

export const pairTxtFilename = (metaA: ExportMeta, metaB: ExportMeta) => `natal-pair-${metaA.date}-${metaB.date}.txt`;
