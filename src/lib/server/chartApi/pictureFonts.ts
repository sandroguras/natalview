// The chart picture's fonts for resvg, which has no system fonts on Vercel. The files are OFL subsets written by
// `npm run build:picture-fonts` (scripts/picture-fonts.mjs); each family's licence sits next to them.
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Locale } from '$lib/i18n';

// `?inline` embeds each file in the server bundle as a data URI, so the fonts always travel with the function.
const embedded = import.meta.glob<string>('../fonts/picture/*.{ttf,otf}', {
	query: '?inline',
	import: 'default',
	eager: true
});

/** The family resvg falls back to when a font-family names nothing it has loaded. */
export const PICTURE_DEFAULT_FAMILY = 'Instrument Sans';

// Load order matters: when the primary family lacks a character, resvg takes the first loaded face that has it.
// So the symbol fonts come first (they hold only the astro glyphs): the SYM stack names Noto Sans Symbols 2, which
// keeps only what Noto Sans Symbols lacks, so most glyphs fall through to Noto Sans Symbols loaded ahead of it.
// Then Golos Text, which draws the Cyrillic that Instrument Sans lacks, ahead of Cormorant Garamond.
const LOAD_ORDER = [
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

// resvg-js loads fonts only from files, so the embedded fonts are written once per instance to the temp dir.
let written: string[] | undefined;
function files(): string[] {
	if (written) return written;
	const dir = join(tmpdir(), 'natalview-picture-fonts');
	mkdirSync(dir, { recursive: true });
	return (written = LOAD_ORDER.map((name) => {
		const uri = embedded[`../fonts/picture/${name}`];
		if (!uri) throw new Error(`picture font missing: ${name}`);
		const file = join(dir, name);
		// Written under a unique name and renamed into place, so a parallel process never reads a half-written font.
		const part = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.part`;
		writeFileSync(part, Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64'));
		renameSync(part, file);
		return file;
	}));
}

/**
 * Font files for resvg in load order (it matters: resvg's fallback takes the first loaded face with the character).
 * Every locale gets the same files: there are no Chinese or Japanese faces, and those pictures are never drawn.
 */
export function pictureFontFiles(_locale: Locale): string[] {
	return files();
}
