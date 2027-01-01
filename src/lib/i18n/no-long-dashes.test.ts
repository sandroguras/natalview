// The owner's rule: no long dashes (— or –) anywhere in the site's copy, in any language. They read as machine-written.
// Checks the message files (comments left out), the content texts and the bot's legal pages.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOT_PRIVACY } from '$lib/content/botPrivacy';
import { BOT_TERMS } from '$lib/content/botTerms';
import { BLOG, GUIDES, guideSource } from '$lib/content/guides';

const DASH = /[—–]/;

/** Each line of a source file that still has a dash once its comments are taken out. */
function dashedLines(source: string): string[] {
	const code = source.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ''));
	return code
		.split('\n')
		.map((line, i) => [line.replace(/^\s*\/\/.*$/, ''), i + 1] as const)
		.filter(([line]) => DASH.test(line))
		.map(([line, n]) => `${n}: ${line.trim()}`);
}

const dir = (path: string) => readdirSync(path).map((f) => `${path}/${f}`);

describe('no long dashes in copy', () => {
	for (const file of dir('src/lib/i18n/messages')) {
		it(file, () => expect(dashedLines(readFileSync(file, 'utf8'))).toEqual([]));
	}
	for (const file of [...dir('src/lib/content/texts'), ...dir('src/lib/content/meanings')]) {
		it(file, () => {
			const lines = readFileSync(file, 'utf8').split('\n');
			expect(lines.map((l, i) => `${i + 1}: ${l.trim()}`).filter((l) => DASH.test(l))).toEqual([]);
		});
	}
	for (const file of [
		'src/lib/content/guides.ts',
		'src/routes/(blog)/[[lang=lang]]/blog/indexCopy.ts',
		'src/routes/(blog)/[[lang=lang]]/blog/birth-chart-chatgpt/article.ts',
		'src/routes/(blog)/[[lang=lang]]/blog/birth-chart-aspects-orbs-and-asteroids/article.ts',
		'src/routes/(blog)/[[lang=lang]]/blog/sizuste-free-open-source-ephemeris-library/article.ts',
		...[BLOG, ...GUIDES].map((g) => guideSource(g))
	]) {
		it(file, () => expect(dashedLines(readFileSync(file, 'utf8'))).toEqual([]));
	}
	it('bot privacy policy and terms', () => {
		expect(JSON.stringify([BOT_PRIVACY, BOT_TERMS])).not.toMatch(DASH);
	});
});
