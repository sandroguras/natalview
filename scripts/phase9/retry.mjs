import { buildSync } from 'esbuild';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { outputFiles } = buildSync({
	entryPoints: ['scripts/phase9/runtime.mjs'],
	bundle: true,
	write: false,
	format: 'esm',
	define: { 'import.meta.env.SSR': 'false' }
});
const code = outputFiles[0].contents;
const engine = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const bytes = readFileSync('.cache/sky9.bin');
let calls = 0;
globalThis.fetch = async () => {
	calls++;
	if (calls === 1) return new Response(null, { status: 503 });
	if (calls === 2) return new Response(bytes.subarray(1));
	return new Response(bytes);
};
await assert.rejects(engine.initCharts(), /download failed/);
await assert.rejects(engine.initCharts(), /integrity failure/);
await Promise.all([engine.initCharts(), engine.initEphemeris()]);
assert.equal(calls, 3);
assert(Number.isFinite(engine.bodyPosition(2451545, 'saturn', 'tropical').lon));
