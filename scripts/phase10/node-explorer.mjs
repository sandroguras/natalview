import { readFileSync } from 'node:fs';
import stars from './stars.json' with { type: 'json' };
import { explorer } from './explorer.mjs';
export default explorer(
	readFileSync('static/sky-c8f272ceb11927c59cf17f7cbd3974b86f64a78e5b159d7ca80578fc29635059.bin'),
	readFileSync('static/sky-fe54ce324cc61e7c241e3d700d385a78fa50379faf46760727b6e2bbe25c4cbe.bin'),
	stars,
	readFileSync('scripts/phase11/ranges.bin')
);
