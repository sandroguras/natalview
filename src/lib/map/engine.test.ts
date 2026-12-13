import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// The map library draws its zoom buttons and credit for its own stylesheet. Without it they lay under the map, cut off
// by its box, unseen but still reached with Tab (2026-11-25 to 2026-12-13). It comes with the engine, which loads only
// where a map is drawn, so no other page pays for it.
it("the map library's stylesheet comes with the engine, and with nothing else", () => {
	const src = new URL('../../', import.meta.url);
	const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /\.(svelte|ts|css)$/.test(f));
	const importing = files.filter((f) =>
		/import\s*\(?\s*['"]maplibre-gl\/dist\/maplibre-gl\.css['"]/.test(readFileSync(new URL(f, src), 'utf8'))
	);
	expect(importing).toEqual(['lib/map/engine.ts']);
});
