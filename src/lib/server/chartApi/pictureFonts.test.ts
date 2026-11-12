import { readdirSync, statSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import * as fontkit from 'fontkit';
import { describe, expect, it } from 'vitest';
import { ASPECT_GLYPHS, BODY_GLYPHS, SIGN_GLYPHS } from '$lib/astro/glyphs';
import { fontStacks, SYM } from '$lib/export/chartImage';
import { LOCALES, loadMessages, type Locale } from '$lib/i18n';
import { pictureText } from '../../../../scripts/picture-fonts.mjs';
import { pictureFontFiles } from './pictureFonts';

const SYMBOLS = [
	...SIGN_GLYPHS,
	...Object.values(BODY_GLYPHS)
		.filter((g) => !g.isText)
		.map((g) => g.glyph),
	...Object.values(ASPECT_GLYPHS)
];
// No Chinese or Japanese faces are vendored: those pictures are refused before drawing.
const DRAWN = LOCALES.filter((l) => l !== 'zh' && l !== 'ja');

interface Face {
	file: string;
	family: string;
	font: fontkit.Font;
}

/** The family resvg (fontdb) matches a face by: the typographic family (name ID 16), else the family (name ID 1). */
const familyOf = (font: fontkit.Font) => font.getName('preferredFamily') ?? font.familyName;

const faces = (locale: Locale): Face[] =>
	pictureFontFiles(locale).map((file) => {
		const font = fontkit.openSync(file);
		return { file: basename(file), family: familyOf(font), font };
	});

/**
 * The face resvg draws `ch` with: the first family of the stack that is loaded is primary; if it lacks `ch`, the
 * first face in load order that has it.
 */
function resolve(ch: string, stack: string, loaded: Face[]): Face | undefined {
	const cp = ch.codePointAt(0)!;
	const families = stack.split(',').map((f) => f.trim().replace(/^'(.*)'$/, '$1'));
	const primary = families.find((f) => loaded.some((face) => face.family === f));
	return loaded.find((face) => face.family === primary && face.font.hasGlyphForCodePoint(cp)) ?? loaded.find((face) => face.font.hasGlyphForCodePoint(cp));
}

describe('pictureText', () => {
	it('collects each role and drops the variation selector', () => {
		const t = pictureText([{ image: { title: 'Ab', generatedOn: 'G', footer: 'F' }, result: { sun: 'S', moon: 'M', rising: 'R' }, signs: ['Овен'] }], ['♈\uFE0E']);
		expect(t.serif).toContain('О'); // a sign name
		expect(t.serif).toContain('w'); // the wordmark
		expect(t.sans).toContain('V');
		expect(t.mono).toBe("'0123456789°");
		expect(t.symbols).toBe('♈');
	});
});

describe('pictureFontFiles', () => {
	it('loads the symbol fonts first and Golos Text ahead of Instrument Sans, the same for every locale', () => {
		const order = [
			'NotoSansSymbols-Regular.ttf',
			'NotoSansSymbols2-Regular.ttf',
			'NotoSansMath-Regular.ttf',
			'GolosText-Regular.ttf',
			'InstrumentSans-Regular.ttf',
			'InstrumentSans-SemiBold.ttf',
			'IBMPlexMono-Regular.ttf',
			'IBMPlexMono-Medium.ttf',
			'CormorantGaramond-Regular.ttf',
			'CormorantGaramond-Medium.ttf',
			'CormorantGaramond-Italic.ttf'
		];
		for (const locale of LOCALES) expect(pictureFontFiles(locale).map((f) => basename(f))).toEqual(order);
	});

	it('each font file is the family and weight resvg will look for', () => {
		const table: [string, string, number, boolean][] = [
			['NotoSansSymbols-Regular.ttf', 'Noto Sans Symbols', 400, false],
			['NotoSansSymbols2-Regular.ttf', 'Noto Sans Symbols 2', 400, false],
			['NotoSansMath-Regular.ttf', 'Noto Sans Math', 400, false],
			['GolosText-Regular.ttf', 'Golos Text', 400, false],
			['InstrumentSans-Regular.ttf', 'Instrument Sans', 400, false],
			['InstrumentSans-SemiBold.ttf', 'Instrument Sans', 600, false],
			['IBMPlexMono-Regular.ttf', 'IBM Plex Mono', 400, false],
			['IBMPlexMono-Medium.ttf', 'IBM Plex Mono', 500, false],
			['CormorantGaramond-Regular.ttf', 'Cormorant Garamond', 400, false],
			['CormorantGaramond-Medium.ttf', 'Cormorant Garamond', 500, false],
			['CormorantGaramond-Italic.ttf', 'Cormorant Garamond', 400, true]
		];
		const loaded = faces('en');
		for (const [file, family, weight, italic] of table) {
			const face = loaded.find((f) => f.file === file);
			expect(face, file).toBeDefined();
			expect([face!.family, face!.font['OS/2'].usWeightClass, face!.font.italicAngle !== 0], file).toEqual([family, weight, italic]);
		}
	});

	// On failure a translation gained a character: rerun `npm run build:picture-fonts`.
	it('every character of every drawn locale resolves to a face', async () => {
		for (const locale of DRAWN) {
			const t = pictureText([await loadMessages(locale)], SYMBOLS);
			const { SERIF, SANS, MONO } = fontStacks(locale);
			const loaded = faces(locale);
			const roles: [string, string][] = [
				[t.serif, SERIF],
				[t.sans, SANS],
				[t.mono, MONO],
				[t.symbols, SYM]
			];
			for (const [chars, stack] of roles) for (const ch of chars) expect(resolve(ch, stack, loaded), `${locale} ${ch}`).toBeDefined();
		}
	});

	it('Cyrillic sans text is Golos Text, Cyrillic serif text Cormorant Garamond', async () => {
		for (const locale of ['ru', 'uk'] as const) {
			const t = pictureText([await loadMessages(locale)], SYMBOLS);
			const { SERIF, SANS } = fontStacks(locale);
			const loaded = faces(locale);
			const cyrillic = (s: string) => [...s].filter((ch) => /[Ѐ-ӿ]/.test(ch));
			expect(cyrillic(t.sans).length).toBeGreaterThan(0);
			for (const ch of cyrillic(t.sans)) expect(resolve(ch, SANS, loaded)?.family, `${locale} ${ch}`).toBe('Golos Text');
			for (const ch of cyrillic(t.serif)) expect(resolve(ch, SERIF, loaded)?.family, `${locale} ${ch}`).toBe('Cormorant Garamond');
		}
	});

	it('every astro symbol is in Noto Sans Symbols, Noto Sans Symbols 2 or Noto Sans Math', () => {
		const loaded = faces('en');
		for (const ch of pictureText([], SYMBOLS).symbols) expect(resolve(ch, SYM, loaded)?.family, ch).toMatch(/^Noto Sans (Symbols|Symbols 2|Math)$/);
	});

	it('the zodiac signs and planets share the Noto Sans Symbols design', () => {
		const loaded = faces('en');
		for (const ch of ['♈\uFE0E', '♓\uFE0E', '☿\uFE0E', '♇\uFE0E', '☌\uFE0E']) expect(resolve(pictureText([], [ch]).symbols, SYM, loaded)?.family, ch).toBe('Noto Sans Symbols');
	});
});

describe('pictureFontFiles writes atomically', () => {
	it('leaves only complete font files, no temp parts', () => {
		const files = pictureFontFiles('en');
		const dir = dirname(files[0]);
		for (const f of files) expect(statSync(f).size).toBeGreaterThan(1000);
		expect(readdirSync(dir).filter((n) => n.endsWith('.part'))).toEqual([]);
	});
});
