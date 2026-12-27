import { describe, expect, it } from 'vitest';
import type { Reading, ReadingSection } from '$lib/reading/types';
import { SectionScanner } from './scanner';

const section = (heading: string, extra: Partial<ReadingSection> = {}): ReadingSection => ({
	heading,
	basis: [{ body: 'sun', owner: 'none', aspect: 'square', other: 'moon' }],
	paragraphs: ['First paragraph.', 'Second paragraph.'],
	strengths: [],
	watchOut: [],
	...extra
});

const reading: Reading = {
	sections: [
		section('Strong outside, sensitive inside', { strengths: ['Steady'], watchOut: ['Hiding hurt'] }),
		section('A builder')
	],
	summary: 'All of it, in one paragraph.'
};
const text = JSON.stringify(reading);

/** Feeds `s` in pieces of `size` characters and collects everything `push` returns. */
function feed(scanner: SectionScanner, s: string, size: number): ReadingSection[] {
	const out: ReadingSection[] = [];
	for (let i = 0; i < s.length; i += size) out.push(...scanner.push(s.slice(i, i + size)));
	return out;
}

describe('SectionScanner', () => {
	it('returns every section and then the whole reading', () => {
		const sc = new SectionScanner();
		expect(sc.push(text)).toEqual(reading.sections);
		expect(sc.finish()).toEqual(reading);
	});

	it('returns each section once, right after its closing brace, when the text comes a character at a time', () => {
		const sc = new SectionScanner();
		const seen: { at: number; s: ReadingSection }[] = [];
		for (let i = 0; i < text.length; i++) for (const s of sc.push(text[i])) seen.push({ at: i, s });
		expect(seen.map((x) => x.s)).toEqual(reading.sections);
		const firstEnd =
			text.indexOf(JSON.stringify(reading.sections[0])) + JSON.stringify(reading.sections[0]).length - 1;
		expect(seen[0].at).toBe(firstEnd);
		expect(sc.finish()).toEqual(reading);
	});

	it('is not fooled by braces, brackets, quotes and backslashes inside the text', () => {
		const tricky: Reading = {
			sections: [
				section('Сила «внутри» {не} [снаружи] "quoted" \\ end', {
					paragraphs: ['a } b ] c { d [', '„Zitat“ \\" still text']
				})
			],
			summary: 'ok'
		};
		const sc = new SectionScanner();
		expect(feed(sc, JSON.stringify(tricky), 3)).toEqual(tricky.sections);
		expect(sc.finish()).toEqual(tricky);
	});

	it('keeps the finished sections of a reading that was cut off', () => {
		const cut = text.slice(0, text.indexOf('A builder') + 4);
		const sc = new SectionScanner();
		expect(feed(sc, cut, 7)).toEqual([reading.sections[0]]);
		expect(sc.finish()).toBeNull();
	});

	it('rejects unknown model values before streaming them', () => {
		const scanner = new SectionScanner();
		expect(scanner.push(text.replaceAll('"sun"', '"invented"'))).toEqual([]);
		expect(scanner.finish()).toBeNull();
	});

	it('skips a section that is missing a field', () => {
		const broken = JSON.stringify({
			sections: [{ heading: 'x', basis: [], paragraphs: [], strengths: [] }, section('Good')],
			summary: 's'
		});
		const sc = new SectionScanner();
		expect(sc.push(broken)).toEqual([section('Good')]);
		expect(sc.finish()).toBeNull();
	});

	it('works when the summary comes before the sections', () => {
		const flipped = JSON.stringify({ summary: reading.summary, sections: reading.sections });
		const sc = new SectionScanner();
		expect(feed(sc, flipped, 5)).toEqual(reading.sections);
		expect(sc.finish()).toEqual({ summary: reading.summary, sections: reading.sections });
	});
});
