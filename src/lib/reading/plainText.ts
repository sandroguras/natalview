import { formatDegMin, formatOrb } from '$lib/astro/format';
import { pairLabels, type PairLabels, type PairTopic } from '$lib/content/pair';
import type { Messages } from '$lib/i18n';
import { resolveBasis, type BasisContext, type ResolvedBasis } from './basis';
import type { Reading, ReadingTopic } from './types';

/**
 * One basis item in words, in the visitor's language: "Sun square Moon, orb 3°20'" or "Sun in Gemini 12°34', house 10".
 * In a pair, each body carries its person's name (their Sun sign, as on the pair page): "Leo Mars opposite Gemini Moon".
 */
export function basisWords(b: ResolvedBasis, m: Messages, names?: Pick<PairLabels, 'a' | 'b'>): string {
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

/** The reading as plain text, for Copy text and Save as .txt. Basis items the chart doesn't have are left out. */
export function readingText(r: Reading, ctx: BasisContext, title: string, m: Messages): string {
	const names = ctx.mode === 'pair' ? pairLabels(ctx.a, ctx.b, m) : undefined;
	const blocks: string[] = [title];
	for (const s of r.sections) {
		const basis = s.basis.map((ref) => resolveBasis(ref, ctx)).filter((b) => b !== null).map((b) => basisWords(b, m, names));
		blocks.push([s.heading, ...(basis.length ? [basis.join(' · ')] : [])].join('\n'));
		blocks.push(...s.paragraphs);
		if (s.strengths.length) blocks.push([`${m.reading.strengths}:`, ...s.strengths.map((x) => `- ${x}`)].join('\n'));
		if (s.watchOut.length) blocks.push([`${m.reading.watchOut}:`, ...s.watchOut.map((x) => `- ${x}`)].join('\n'));
	}
	blocks.push(`${m.reading.summary}\n${r.summary}`, m.reading.disclaimer);
	return blocks.join('\n\n') + '\n';
}

export const readingFilename = (mode: 'single' | 'pair', topic: ReadingTopic | PairTopic) =>
	mode === 'pair' ? `natal-pair-reading-${topic}.txt` : `natal-reading-${topic}.txt`;
