import { query, target } from './source.mjs';
// Planet-center kernels for Neptune and Pluto start days after the date picker.
// Use system barycenters for the few padding points before kernel coverage.
for (let i = 8; i < 15; i++) {
	const id = i < 10 ? i : target(1799, i);
	const start = i === 8 ? '1799-12-05' : '1799-12-07';
	await query(id, start, '1800-01-01', 4, '.cache/edge7-' + i + '.json');
}
