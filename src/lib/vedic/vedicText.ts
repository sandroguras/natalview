import { formatDegMin } from '$lib/astro/format';
import { SIGN_NAMES_EN as SIGN_NAMES } from '$lib/astro/glyphs';
import { bornText, settingsText, type ExportMeta, type Topic } from '$lib/export/aiText';
import type { Messages } from '$lib/i18n';
import en from '$lib/i18n/messages/en';
import { VEDIC_SETTINGS } from './castVedic';
import { currentPeriod } from './dasha';
import { jdToDate } from './dashaView';
import { grahaName } from './names';
import type { GrahaId, VedicChart, VedicPoint } from './types';

/** The instructions, in the visitor's language, as the Western text has them, but asking for a Vedic reading. */
function prompt(topic: Topic, timeKnown: boolean, m: Messages): string {
	const lines = [
		...m.vedic.ai.intro,
		'',
		m.ai.focus(m.topics[topic]),
		m.ai.guidelinesTitle,
		...m.vedic.ai.guidelines
	];
	if (!timeKnown) lines.push(m.vedic.ai.unknownTime);
	if (m.ai.answerIn) lines.push(m.ai.answerIn);
	return lines.join('\n');
}

/** English names throughout the data part, which AIs read unambiguously (as the Western text). */
const name = (p: VedicPoint) => (p.id === 'lagna' ? 'Lagna' : grahaName(p.id as GrahaId, en));
const signs = (list: number[]) => list.map((s) => SIGN_NAMES[s]).join(' or ');
const nakshatras = (p: VedicPoint) =>
	p.nakshatras.map((n) => en.vedic.nakshatras[n]).join(' or ') +
	(p.nakshatras.length === 1 && p.pada !== null ? ` pada ${p.pada}` : '');

/**
 * One row: "Sun      19°21' Aquarius     Shatabhisha pada 4        house 7   navamsa Gemini   retrograde". Without a
 * birth time the degree is the one at local noon, marked "about", and a planet that changes sign or nakshatra that
 * day lists every candidate.
 */
function pointLine(p: VedicPoint, timeKnown: boolean): string {
	const where =
		p.signs.length === 1
			? `${timeKnown ? '' : 'about '}${formatDegMin(p.lon)} ${SIGN_NAMES[p.signs[0]]}`
			: signs(p.signs);
	const parts = [name(p).padEnd(8), where.padEnd(timeKnown ? 19 : 25), nakshatras(p).padEnd(26)];
	if (p.house !== null) parts.push(`house ${p.house}`.padEnd(9));
	if (p.navamsa !== null) parts.push(`navamsa ${SIGN_NAMES[p.navamsa]}`.padEnd(20));
	if (p.retrograde) parts.push('retrograde');
	return parts.join(' ').trimEnd();
}

/** "2031-08": the periods are not exact to the day (an hour of birth time moves them by months). */
const month = (jd: number) => jdToDate(jd).toISOString().slice(0, 7);

/** Where house 1 is: the lagna, the Moon's sign, or nowhere. */
function housesLine(c: VedicChart): string {
	if (c.houseBase === 'lagna') return 'Houses: whole sign, counted from the Lagna';
	if (c.houseBase === 'moon')
		return "Houses: whole sign, counted from the Moon's sign (Chandra lagna), as the birth time is unknown";
	return 'Houses: none, as the birth time is unknown and the Moon changes sign on this day';
}

/**
 * The text for your own AI chat: the prompt first (visitor's language), then the Vedic chart in English. The
 * periods carry their dates: this file stays on the visitor's device, unlike the reading request. Never includes
 * a person's name.
 */
export function buildVedicAiText(
	chart: VedicChart,
	meta: ExportMeta,
	topic: Topic,
	m: Messages,
	nowJd: number
): string {
	// As the Western text: the time counts when the form gave one and the chart used it.
	const timeKnown = meta.time !== null && chart.timeKnown;
	const out = [
		prompt(topic, timeKnown, m),
		'',
		'VEDIC CHART (JYOTISH)',
		`Born: ${bornText(meta, timeKnown)}, ${meta.placeLabel}, ${meta.lat}, ${meta.lon}`,
		`Settings: ${settingsText(VEDIC_SETTINGS(chart.node), chart.houseBase ? 'whole-sign' : null)}`,
		housesLine(chart),
		''
	];
	if (chart.lagna) out.push('LAGNA', pointLine(chart.lagna, timeKnown), '');
	else out.push('LAGNA', 'Unknown: the birth time is not given.', '');
	out.push(
		timeKnown ? 'GRAHAS' : 'GRAHAS (at local noon; the birth time is unknown)',
		...chart.grahas.map((g) => pointLine(g, timeKnown))
	);
	out.push('', 'VIMSHOTTARI DASHA');
	if (!chart.dasha) {
		out.push('Not calculated: the periods need the birth time, as one hour moves their dates by months.');
	} else {
		const now = nowJd < chart.birthJd ? null : currentPeriod(chart.dasha, nowJd);
		if (now) {
			const n = (id: GrahaId) => grahaName(id, en);
			out.push(`Current mahadasha: ${n(now.maha.lord)}, ${month(now.maha.startJd)} to ${month(now.maha.endJd)}`);
			out.push(
				`Current antardasha: ${n(now.antar.lord)}, ${month(now.antar.startJd)} to ${month(now.antar.endJd)}`
			);
		} else {
			out.push('Current period: none (the date is outside the 120 years counted from birth)');
		}
		out.push('Mahadashas (start, year-month):');
		chart.dasha.forEach((maha, i) => {
			const note = i === 0 ? ' (began before birth)' : '';
			out.push(`${grahaName(maha.lord, en).padEnd(8)} from ${month(maha.startJd)}${note}`);
		});
	}
	return out.join('\n') + '\n';
}

export const vedicTxtFilename = (meta: ExportMeta) => `vedic-chart-${meta.date}.txt`;
