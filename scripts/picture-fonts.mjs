// Writes the chart picture's font subsets into src/lib/server/fonts/picture/ (resvg on Vercel has no system fonts).
// Run: npm run build:picture-fonts. It reads the OFL sources from the folder given as the first argument, laid out
// as in github.com/google/fonts/ofl: cormorantgaramond/, instrumentsans/, golostext/, ibmplexmono/,
// notosanssymbols/, notosanssymbols2/, notosansmath/, each with its OFL.txt. Rerun it whenever a translation the picture draws changes.

import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const VS = '\uFE0E';

/** @param {string[]} parts */
function uniqueSorted(parts) {
	const cps = new Set([...parts.join('')].map((ch) => /** @type {number} */ (ch.codePointAt(0))));
	cps.delete(VS.charCodeAt(0));
	return String.fromCodePoint(...[...cps].sort((a, b) => a - b));
}

/**
 * Every character each role can draw in the picture for these messages: unique code points, sorted, U+FE0E removed.
 * @param {{ image: { title: string; generatedOn: string; footer: string }; result: { sun: string; moon: string; rising: string }; signs: string[] }[]} messages
 * @param {string[]} symbols
 * @returns {{ serif: string; sans: string; mono: string; symbols: string }}
 */
export function pictureText(messages, symbols) {
	return {
		serif: uniqueSorted([...messages.flatMap((m) => [m.image.title, ...m.signs]), 'natalview.com']),
		sans: uniqueSorted([...messages.flatMap((m) => [m.image.generatedOn, m.image.footer, m.result.sun, m.result.moon, m.result.rising]), 'ASC DSC MC IC Vx AC']),
		mono: uniqueSorted(["0123456789°'"]),
		symbols: uniqueSorted(symbols)
	};
}

async function main() {
	const { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } = await import('node:fs');
	const { join } = await import('node:path');
	const { default: subsetFont } = await import('subset-font');
	const fontkit = await import('fontkit');

	const srcArg = process.argv[2];
	if (!srcArg) throw new Error('usage: node scripts/picture-fonts.mjs <folder with the google/fonts ofl sources>');
	const src = (/** @type {string} */ path) => join(srcArg, path);
	const out = fileURLToPath(new URL('../src/lib/server/fonts/picture/', import.meta.url));
	const root = new URL('../src/lib/', import.meta.url);
	// Computed specifiers, so Node strips the types at run time and the type checker leaves the .ts paths alone.
	const load = (/** @type {string} */ path) => import(new URL(path, root).href);

	const { LOCALES } = await load('i18n/locales.ts');
	const messages = await Promise.all(LOCALES.map(async (/** @type {string} */ l) => (await load(`i18n/messages/${l}.ts`)).default));
	const { SIGN_GLYPHS, BODY_GLYPHS, ASPECT_GLYPHS } = await load('astro/glyphs.ts');
	/** @type {string[]} */
	const symbols = [
		...SIGN_GLYPHS,
		.../** @type {{ glyph: string; isText: boolean }[]} */ (Object.values(BODY_GLYPHS)).filter((g) => !g.isText).map((g) => g.glyph),
		.../** @type {string[]} */ (Object.values(ASPECT_GLYPHS))
	];
	const text = pictureText(messages, symbols);
	let ascii = '';
	for (let cp = 0x20; cp <= 0x7e; cp++) ascii += String.fromCodePoint(cp);

	// Each symbol goes to the first symbol font that has it, in the order resvg falls back through them: Noto Sans
	// Symbols draws nearly all, so the glyphs share one design; Symbols 2 and Math only fill its gaps. Checked before
	// anything is written, so a failed run leaves the vendored fonts as they were.
	/** @type {{ from: string; to: string; chars: string; variationAxes?: Record<string, number> }[]} */
	const symbolFonts = [
		{ from: 'notosanssymbols/NotoSansSymbols[wght].ttf', to: 'NotoSansSymbols-Regular.ttf', chars: '', variationAxes: { wght: 400 } },
		{ from: 'notosanssymbols2/NotoSansSymbols2-Regular.ttf', to: 'NotoSansSymbols2-Regular.ttf', chars: '' },
		{ from: 'notosansmath/NotoSansMath-Regular.ttf', to: 'NotoSansMath-Regular.ttf', chars: '' }
	];
	const faces = symbolFonts.map((f) => fontkit.openSync(src(f.from)));
	/** @type {string[]} */
	const missing = [];
	for (const ch of text.symbols) {
		const cp = /** @type {number} */ (ch.codePointAt(0));
		const i = faces.findIndex((face) => face.hasGlyphForCodePoint(cp));
		if (i < 0) missing.push(`${ch} U+${cp.toString(16).toUpperCase()}`);
		else symbolFonts[i].chars += ch;
	}
	if (missing.length) throw new Error(`no symbol font has ${missing.join(', ')}`);

	rmSync(out, { recursive: true, force: true });
	mkdirSync(out, { recursive: true });

	/**
	 * @param {string} from
	 * @param {string} to
	 * @param {string} chars
	 * @param {Record<string, number>} [variationAxes]
	 */
	async function subset(from, to, chars, variationAxes) {
		// Name IDs 16 and 17 carry the family resvg matches on ('Cormorant Garamond', not the default instance's name).
		const font = await subsetFont(readFileSync(src(from)), chars, { targetFormat: 'sfnt', preserveNameIds: [16, 17], variationAxes });
		writeFileSync(join(out, to), font);
	}

	const serif = uniqueSorted([text.serif, ascii]);
	const sans = uniqueSorted([text.sans, ascii]);
	await subset('cormorantgaramond/CormorantGaramond[wght].ttf', 'CormorantGaramond-Regular.ttf', serif, { wght: 400 });
	await subset('cormorantgaramond/CormorantGaramond[wght].ttf', 'CormorantGaramond-Medium.ttf', serif, { wght: 500 });
	await subset('cormorantgaramond/CormorantGaramond-Italic[wght].ttf', 'CormorantGaramond-Italic.ttf', serif, { wght: 400 });
	await subset('instrumentsans/InstrumentSans[wdth,wght].ttf', 'InstrumentSans-Regular.ttf', sans, { wght: 400, wdth: 100 });
	await subset('instrumentsans/InstrumentSans[wdth,wght].ttf', 'InstrumentSans-SemiBold.ttf', sans, { wght: 600, wdth: 100 });
	await subset('golostext/GolosText[wght].ttf', 'GolosText-Regular.ttf', sans, { wght: 400 });
	for (const f of symbolFonts) await subset(f.from, f.to, f.chars, f.variationAxes);

	// The mono role is vendored unmodified.
	for (const f of ['IBMPlexMono-Regular.ttf', 'IBMPlexMono-Medium.ttf']) copyFileSync(src(`ibmplexmono/${f}`), join(out, f));

	const licences = { CormorantGaramond: 'cormorantgaramond', InstrumentSans: 'instrumentsans', GolosText: 'golostext', IBMPlexMono: 'ibmplexmono', NotoSansSymbols: 'notosanssymbols', NotoSansSymbols2: 'notosanssymbols2', NotoSansMath: 'notosansmath' };
	for (const [family, dir] of Object.entries(licences)) copyFileSync(src(`${dir}/OFL.txt`), join(out, `OFL-${family}.txt`));

	let total = 0;
	for (const f of readdirSync(out).sort()) {
		const size = statSync(join(out, f)).size;
		total += size;
		console.log(`${f.padEnd(34)} ${(size / 1024).toFixed(1).padStart(7)} KB`);
	}
	console.log(`${'total'.padEnd(34)} ${(total / 1024).toFixed(1).padStart(7)} KB`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
