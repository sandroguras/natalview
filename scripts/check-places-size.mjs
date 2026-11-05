// Fails if any place shard is over budget once gzipped.
import { readdir, readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

const BUDGET = 3_000_000;
const dir = new URL('../static/data/places/', import.meta.url);
let total = 0;
let worst = ['', 0];
for (const f of await readdir(dir)) {
	const gz = gzipSync(await readFile(new URL(f, dir)), { level: 9 }).length;
	total += gz;
	if (gz > worst[1]) worst = [f, gz];
}
console.log(`largest shard ${worst[0]}: ${worst[1]} bytes gzipped (budget ${BUDGET}); all shards ${total} bytes`);
if (worst[1] > BUDGET) process.exit(1);
