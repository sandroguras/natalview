import { formatDegMin, formatOrb } from '$lib/astro/format';
import { BODY_NAMES_EN as BODY_NAMES, SIGN_NAMES_EN as SIGN_NAMES } from '$lib/astro/glyphs';
import type { Messages } from '$lib/i18n';
import type { Chart, HouseSystem, Point } from '$lib/astro/types';
import { formatOffsetSeconds } from '$lib/time/resolve';

export type Topic = 'personality' | 'love' | 'work' | 'year';
export const TOPICS: Topic[] = ['personality', 'love', 'work', 'year'];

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

/** The instructions, in the visitor's language. Other languages also ask the AI to answer in that language. */
function prompt(topic: Topic, timeKnown: boolean, m: Messages): string {
	const lines = [...m.ai.intro, '', m.ai.focus(m.topics[topic]), m.ai.guidelinesTitle, ...m.ai.guidelines];
	if (!timeKnown) lines.push(m.ai.unknownTime);
	if (m.ai.answerIn) lines.push(m.ai.answerIn);
	return lines.join('\n');
}

function pointLine(p: Point): string {
	const parts = [BODY_NAMES[p.id].padEnd(9), `${formatDegMin(p.lon)} ${SIGN_NAMES[p.sign]}`.padEnd(19)];
	if (p.house !== null) parts.push(`house ${p.house}`.padEnd(9));
	if (p.retrograde) parts.push('retrograde');
	return parts.join(' ').trimEnd();
}

/**
 * The text copied for an AI chat: prompt first (visitor's language), then the chart (always English, which AIs
 * read unambiguously). Never includes a person's name.
 */
export function buildAiText(chart: Chart, meta: ExportMeta, topic: Topic, m: Messages): string {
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
		prompt(topic, timeKnown, m),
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
