import assert from 'node:assert/strict';
for (const route of ['reading', 'chart-reading']) {
	const endpoint = await import(
		new URL('../.svelte-kit/output/server/entries/endpoints/api/' + route + '/_server.ts.js', import.meta.url)
	);
	assert.equal(typeof endpoint.POST, 'function', route);
}
