import { formatDegMin, formatOrb } from '$lib/astro/format';
import { transitName } from '$lib/transits/text';
import { distinctNames, pairLabels, type PairLabels, type PairNames } from '$lib/content/pair';
import { plainMarks, showNames } from './marks';
import type { Messages } from '$lib/i18n';
import { grahaName } from '$lib/vedic/names';
import type { GrahaId, VedicPoint } from '$lib/vedic/types';
import { resolveBasis, type BasisContext, type ResolvedBasis } from './basis';
import type { Reading } from './types';

/**
 * One basis item in words, in the visitor's language: "Sun square Moon, orb 3°20'" or "Sun in Gemini 12°34', house 10".
 * In a pair, each body carries its person's name (their Sun sign, as on the pair page): "Leo Mars opposite Gemini Moon".
 * A Vedic item: "Moon in Scorpio, house 4, Anuradha pada 1", "Mars aspects Moon" or "Ketu / Moon period".
 */
export function basisWords(b: ResolvedBasis, m: Messages, names?: Pick<PairLabels, 'a' | 'b'>): string {
	if (b.kind === 'graha') return vedicPlacementWords(b.point, m);
	if (b.kind === 'drishti') return m.vedic.basis.aspects(grahaName(b.from, m), grahaName(b.to, m));
	if (b.kind === 'period') return m.vedic.basis.period(grahaName(b.maha, m), grahaName(b.antar, m));
	if (b.kind === 'transit')
		return `${transitName(m, b.transit, b.type, b.natal)}, ${m.reading.orb(formatOrb(b.orb))}`;
	if (b.kind === 'skyPlacement') {
		const where = `${m.table.inSign(m.bodies[b.id], m.signs[Math.floor(b.lon / 30) % 12])} ${formatDegMin(b.lon)}`;
		return `${m.sky.yourSky}: ${where}${b.house !== null ? `, ${m.reading.house(b.house)}` : ''}`;
	}
	const who = (o: 'A' | 'B' | null) => (o && names ? (o === 'A' ? names.a : names.b) : o);
	if (b.kind === 'placement') {
		const p = b.point;
		const where = `${m.table.inSign(m.bodies[p.id], m.signs[p.sign])} ${formatDegMin(p.lon)}`;
		return `${b.owner ? `${who(b.owner)}: ` : ''}${where}${p.house !== null ? `, ${m.reading.house(p.house)}` : ''}`;
	}
	const a = `${b.aOwner ? `${who(b.aOwner)} ` : ''}${m.bodies[b.a]}`;
	const other = `${b.bOwner ? `${who(b.bOwner)} ` : ''}${m.bodies[b.b]}`;
	return `${a} ${m.aspects[b.type]} ${other}, ${m.reading.orb(formatOrb(b.orb))}`;
}

/** The name of a graha or the lagna, as the Vedic table says it. */
export const vedicPointName = (p: VedicPoint, m: Messages) =>
	p.id === 'lagna' ? m.vedic.lagna : grahaName(p.id as GrahaId, m);

/**
 * "Moon in Scorpio, house 4, Anuradha pada 1". Without a birth time only what holds all day is said: no sign
 * when it changes, no nakshatra when there are several, no pada when it changes. No degree, as in the chips.
 */
function vedicPlacementWords(p: VedicPoint, m: Messages): string {
	const name = vedicPointName(p, m);
	const parts = [p.signs.length === 1 ? m.table.inSign(name, m.signs[p.signs[0]]) : name];
	if (p.house !== null) parts.push(m.reading.house(p.house));
	if (p.nakshatras.length === 1)
		parts.push(`${m.vedic.nakshatras[p.nakshatras[0]]}${p.pada !== null ? ` ${m.vedic.table.pada(p.pada)}` : ''}`);
	return parts.join(', ');
}

/**
 * The reading as plain text, for Copy text and Save as .txt. Basis items the chart doesn't have are left out.
 * `saved`: a pair's names from My people, shown as on the page.
 */
export function readingText(
	r: Reading,
	ctx: BasisContext,
	title: string,
	m: Messages,
	saved?: PairNames | null
): string {
	const names = ctx.mode === 'pair' ? pairLabels(ctx.a, ctx.b, m, saved) : undefined;
	const who = distinctNames(saved, m);
	const say = (t: string) => showNames(t, who, m);
	const blocks: string[] = [title];
	for (const s of r.sections) {
		const basis = s.basis
			.map((ref) => resolveBasis(ref, ctx))
			.filter((b) => b !== null)
			.map((b) => basisWords(b, m, names));
		blocks.push([plainMarks(s.heading), ...(basis.length ? [basis.join(' · ')] : [])].join('\n'));
		blocks.push(...s.paragraphs.map(say));
		if (s.strengths.length)
			blocks.push([`${m.reading.strengths}:`, ...s.strengths.map((x) => `- ${say(x)}`)].join('\n'));
		if (s.watchOut.length)
			blocks.push([`${m.reading.watchOut}:`, ...s.watchOut.map((x) => `- ${say(x)}`)].join('\n'));
	}
	blocks.push(`${m.reading.summary}\n${say(r.summary)}`, m.reading.disclaimer);
	return blocks.join('\n\n') + '\n';
}

/**
 * A city's name for a file name: Latin letters and digits, accents dropped ("lisbon-", "sao-paulo-"), or nothing.
 * Browsers may turn a name in other letters into "download", so the page passes the city's English name.
 */
const citySlug = (city: string) => {
	const slug = city
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
	return slug ? `${slug}-` : '';
};

export const readingFilename = (mode: 'single' | 'pair' | 'vedic' | 'sky' | 'city', topic: string, city = '') =>
	mode === 'city'
		? `city-reading-${citySlug(city)}${topic}.txt`
		: mode === 'sky'
			? `natal-sky-reading-${topic}.txt`
			: mode === 'pair'
				? `natal-pair-reading-${topic}.txt`
				: mode === 'vedic'
					? `vedic-reading-${topic}.txt`
					: `natal-reading-${topic}.txt`;
