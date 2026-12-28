import { ASPECT_TYPES, parseAdvanced } from '$lib/astro/advanced';
import { formatDegMin, formatOrb } from '$lib/astro/format';
import { BODY_NAMES_EN as BODY_NAMES, SIGN_NAMES_EN as SIGN_NAMES } from '$lib/astro/glyphs';
import type { Messages } from '$lib/i18n';
import type { Chart, ChartSettings, HouseSystem, Point } from '$lib/astro/types';
import type { ReadingTopic, SkyTopic } from '$lib/reading/types';

export type Topic = 'personality' | 'love' | 'work' | 'year';
export const TOPICS: Topic[] = ['personality', 'love', 'work', 'year'];

/**
 * The focus the picker shows: the sky's own while the day's sky is on, the chart's otherwise. The text for AI is
 * written with it, so the file never names another focus than the one on the screen.
 */
export const shownFocus = (
	topic: ReadingTopic,
	sky: { on: boolean; topic: SkyTopic } | null
): ReadingTopic | SkyTopic => (sky?.on ? sky.topic : topic);

/** A focus in the visitor's language, the same words on the picker and in the text for AI. */
export const focusName = (topic: Topic | SkyTopic, m: Messages): string =>
	topic === 'overall' ? m.sky.overall : m.topics[topic];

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
	placidus: 'Placidus',
	'whole-sign': 'Whole Sign',
	koch: 'Koch',
	equal: 'Equal',
	porphyry: 'Porphyry',
	regiomontanus: 'Regiomontanus',
	campanus: 'Campanus'
};

/** "12°34' Aries": a longitude as degree and sign. Shared with the pair text. */
export const where = (lon: number) =>
	`${formatDegMin(lon)} ${SIGN_NAMES[Math.floor((((lon % 360) + 360) % 360) / 30)]}`;

/**
 * What the texts for AI may read of the birth: only whether there is a time. They are made to be handed to someone
 * else's AI, which needs the positions, not the date, time or place; the Incognito tick over the button promises so.
 */
export type BirthTimeOnly = Pick<ExportMeta, 'time'>;

/** Whether the birth time counts: given in the form and used by the chart. */
export const timeKnownOf = (c: Chart, meta: BirthTimeOnly) => meta.time !== null && c.input.timeKnown;

/** All a text for AI says about the birth: whether the time is known (as the site's own reading request does). */
export const birthTimeLine = (timeKnown: boolean) => `Birth time: ${timeKnown ? 'known' : 'unknown'}`;

/** What differs from the standard aspects and bodies, so an AI doesn't read a missing aspect as an absent contact. */
function advancedText(s: ChartSettings): string[] {
	const advanced = parseAdvanced(s.advanced);
	if (!advanced) return [];
	const { disabled, orbs, asteroids } = advanced;
	const own = ASPECT_TYPES.filter((t) => orbs[t] !== undefined && !disabled.includes(t));
	return [
		...(asteroids.length ? [`asteroids included: ${asteroids.map((id) => BODY_NAMES[id]).join(', ')}`] : []),
		...(disabled.length ? [`aspects left out: ${disabled.join(', ')}`] : []),
		...(own.length ? [`custom maximum orbs: ${own.map((t) => `${t} ${orbs[t]}°`).join(', ')}`] : [])
	];
}

/** The "Settings:" value: zodiac, house system (when houses were drawn), node and any advanced settings. */
export function settingsText(s: ChartSettings, houseSystem: HouseSystem | null): string {
	const standard = [
		s.zodiac === 'tropical' ? 'tropical zodiac' : 'sidereal zodiac (Lahiri)',
		...(houseSystem ? [`${HOUSE_LABELS[houseSystem]} houses`] : []),
		`${s.node} node`
	].join(', ');
	return [standard, ...advancedText(s)].join('; ');
}

/** The instructions, in the visitor's language. Other languages also ask the AI to answer in that language. */
function prompt(topic: Topic | SkyTopic, timeKnown: boolean, m: Messages): string {
	const lines = [...m.ai.intro, '', m.ai.focus(focusName(topic, m)), m.ai.guidelinesTitle, ...m.ai.guidelines];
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
 * read unambiguously). Never includes a person's name, nor the birth date, time or place.
 */
export function buildAiText(chart: Chart, meta: BirthTimeOnly, topic: Topic | SkyTopic, m: Messages): string {
	const timeKnown = timeKnownOf(chart, meta);
	const out = [
		prompt(topic, timeKnown, m),
		'',
		'NATAL CHART',
		birthTimeLine(timeKnown),
		`Settings: ${settingsText(chart.input.settings, chart.houseSystemUsed)}`,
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
			out.push(
				`${BODY_NAMES[a.a]} ${a.type} ${BODY_NAMES[a.b]} (${formatOrb(a.orb)}, ${a.applying ? 'applying' : 'separating'})`
			);
		}
	}
	return out.join('\n') + '\n';
}

/** The file travels to the AI under its name, so the name has no birth date either. */
export const AI_TEXT_FILENAME = 'natal-chart.txt';
