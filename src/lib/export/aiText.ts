import { formatDegMin, formatOrb } from '$lib/astro/format';
import { BODY_NAMES, SIGN_NAMES } from '$lib/astro/glyphs';
import type { Chart, HouseSystem, Point } from '$lib/astro/types';
import { formatOffsetSeconds } from '$lib/time/resolve';

export type Topic = 'personality' | 'love' | 'work' | 'year';

export const TOPIC_LABELS: Record<Topic, string> = {
	personality: 'Personality',
	love: 'Love & relationships',
	work: 'Work & purpose',
	year: 'The year ahead'
};

export interface ExportMeta {
	date: string;
	time: string | null;
	offsetSeconds: number;
	tz: string;
	placeLabel: string;
	lat: number;
	lon: number;
}

const HOUSE_LABELS: Record<HouseSystem, string> = {
	placidus: 'Placidus', 'whole-sign': 'Whole Sign', koch: 'Koch', equal: 'Equal', porphyry: 'Porphyry',
	regiomontanus: 'Regiomontanus', campanus: 'Campanus'
};

const where = (lon: number) => `${formatDegMin(lon)} ${SIGN_NAMES[Math.floor((((lon % 360) + 360) % 360) / 30)]}`;

function prompt(topic: Topic, timeKnown: boolean): string {
	const lines = [
		'You are a thoughtful, experienced astrologer. Read the natal chart below and',
		'explain it in plain, warm language for someone with no astrology background.',
		'',
		`Focus: ${TOPIC_LABELS[topic]}.`,
		'Guidelines:',
		'- Treat astrology as a tool for self-reflection, not a prediction of fate.',
		'- No medical, legal or financial advice. No predictions of death, illness or disaster.',
		'- Start with the big picture (Sun, Moon, Rising), then the strongest themes.',
		'- Mention the specific placements you base each point on.',
		'- End by inviting me to ask follow-up questions.'
	];
	if (!timeKnown) lines.push('Birth time is unknown: ignore houses, the Ascendant and the MC.');
	return lines.join('\n');
}

function pointLine(p: Point): string {
	const parts = [BODY_NAMES[p.id].padEnd(9), `${formatDegMin(p.lon)} ${SIGN_NAMES[p.sign]}`.padEnd(19)];
	if (p.house !== null) parts.push(`house ${p.house}`.padEnd(9));
	if (p.retrograde) parts.push('retrograde');
	return parts.join(' ').trimEnd();
}

/** The text copied for an AI chat: prompt first, then the chart. Never includes a person's name. */
export function buildAiText(chart: Chart, meta: ExportMeta, topic: Topic): string {
	const timeKnown = meta.time !== null && chart.input.timeKnown;
	const s = chart.input.settings;
	const settings = [
		s.zodiac === 'tropical' ? 'tropical zodiac' : 'sidereal zodiac (Lahiri)',
		...(chart.houseSystemUsed ? [`${HOUSE_LABELS[chart.houseSystemUsed]} houses`] : []),
		`${s.node} node`
	].join(', ');
	const born = timeKnown
		? `${meta.date} ${meta.time} (${formatOffsetSeconds(meta.offsetSeconds)}, ${meta.tz})`
		: `${meta.date}, time unknown`;

	const out = [
		prompt(topic, timeKnown),
		'',
		'NATAL CHART',
		`Born: ${born}, ${meta.placeLabel}, ${meta.lat}, ${meta.lon}`,
		`Settings: ${settings}`,
		'',
		'PLANETS AND POINTS',
		...chart.points.filter((p) => p.id !== 'asc' && p.id !== 'mc').map(pointLine)
	];
	const asc = chart.points.find((p) => p.id === 'asc');
	const mc = chart.points.find((p) => p.id === 'mc');
	if (asc && mc) out.push(`ASC ${where(asc.lon)} | MC ${where(mc.lon)}`);
	if (chart.cusps) out.push('', 'HOUSE CUSPS', chart.cusps.map((c, i) => `${i + 1} ${where(c)}`).join(' | '));
	if (chart.aspects.length) {
		out.push('', 'ASPECTS (orb)');
		for (const a of chart.aspects) {
			out.push(`${BODY_NAMES[a.a]} ${a.type} ${BODY_NAMES[a.b]} (${formatOrb(a.orb)}, ${a.applying ? 'applying' : 'separating'})`);
		}
	}
	return out.join('\n') + '\n';
}

export const txtFilename = (meta: ExportMeta) => `natal-chart-${meta.date}.txt`;
