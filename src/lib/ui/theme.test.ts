import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { initialTheme, nextTheme } from './theme';

describe('initialTheme', () => {
	it('uses a stored choice', () => expect(initialTheme('light', false)).toBe('light'));
	it('follows a light system preference when nothing is stored', () =>
		expect(initialTheme(null, true)).toBe('light'));
	it('defaults to dark', () => expect(initialTheme(null, false)).toBe('dark'));
	it('ignores an unknown stored value', () => expect(initialTheme('garbage', false)).toBe('dark'));
});

describe('nextTheme', () => {
	it('toggles dark to light', () => expect(nextTheme('dark')).toBe('light'));
	it('toggles light to dark', () => expect(nextTheme('light')).toBe('dark'));
});

// The browser draws its own parts (checkboxes, time field, scrollbars) by color-scheme. "light dark" follows the
// device, so on a dark phone the light site had a solid dark empty checkbox. Only the two themes set it.
describe('color-scheme', () => {
	const src = new URL('../../', import.meta.url);
	const read = (file: string) => readFileSync(new URL(file, src), 'utf8');

	it.each(['dark', 'light'])('is %s in that theme', (theme) => {
		const block = read('app.css').match(new RegExp(`:root\\[data-theme=.${theme}.\\]\\s*\\{[^}]*\\}`))?.[0] ?? '';
		expect(block).toMatch(new RegExp(`[{;\\s]color-scheme:\\s*${theme};`));
	});

	it('is set by no component', () => {
		const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.svelte'));
		expect(files.length).toBeGreaterThan(0);
		expect(files.filter((f) => /[{;\s]color-scheme\s*:/.test(read(f)))).toEqual([]);
	});
});
