import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PHONE_LAYOUT } from './layout';

/** Every .svelte file under src, so a new stylesheet with the phone breakpoint is checked too. */
function svelteFiles(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const p = join(dir, name);
		return statSync(p).isDirectory() ? svelteFiles(p) : p.endsWith('.svelte') ? [p] : [];
	});
}

describe('phone layout query', () => {
	it('is the narrow-screen breakpoint or a low touch screen', () => {
		expect(PHONE_LAYOUT).toBe('(max-width: 53.75em), (pointer: coarse) and (max-height: 32em)');
	});
	it('is the same in every stylesheet that switches to the phone layout', () => {
		const files = svelteFiles('src');
		const uses = files.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/@media \(max-width: 53\.75em\)[^{]*/g)].map((m) => ({ f, q: m[0].trim() })));
		expect(uses.length).toBeGreaterThanOrEqual(6);
		for (const u of uses) expect(u.q, u.f).toBe(`@media ${PHONE_LAYOUT}`);
	});
});
