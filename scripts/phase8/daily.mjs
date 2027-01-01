import { query, targets } from '../phase7/source.mjs';
for (const y of [1899, 1999])
	for (let i = 4; i <= 9; i++) {
		await query(targets[i], y + '-01-01', y + 103 + '-06-01', 1, '.cache/day8-' + y + '-' + i + '.json');
		console.log(y, i);
	}
