// The header's room on top on phones has regressed once already (the language and theme buttons ended up under the
// Dynamic Island on a real iPhone whose Safari reported no safe-area inset). Pin both halves of the rule.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const page = readFileSync('src/routes/[[lang=lang]]/+page.svelte', 'utf8');
const rule = page.match(/@media \(pointer: coarse\) and \(orientation: portrait\) \{\s*\.top \{ padding-top: (max\([^;]+\)); \}/)?.[1] ?? '';

it('keeps at least 2.5rem above the header on phones, even when Safari reports no safe-area inset', () => {
	expect(rule).toMatch(/^max\(2\.5rem,/);
});

it('follows the safe-area inset when Safari reports one', () => {
	expect(rule).toContain('env(safe-area-inset-top');
});

it('lets iOS report the inset at all (viewport-fit=cover)', () => {
	expect(readFileSync('src/app.html', 'utf8')).toContain('viewport-fit=cover');
});
