// Use a two-day grid for all eight planets over the high-use 1900–2100 range.
import { query, targets } from './source.mjs';
for (const year of [1899, 1999])
	for (let i = 3; i < 10; i++) {
		const path = '.cache/fine7-' + year + '-' + i + '.json';
		await query(targets[i], year + '-01-01', (year === 1899 ? 2001 : 2102) + '-06-01', 2, path);
		console.log(year, i);
	}
