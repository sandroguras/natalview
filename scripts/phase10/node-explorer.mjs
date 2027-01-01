import { readFileSync } from 'node:fs';
import stars from './stars.json' with { type: 'json' };
import { explorer } from './explorer.mjs';
export default explorer(
	readFileSync('static/sky-1f2298541545e62a060c0e0c4e465e26f5b375b13481c93791efa3bb8f89518c.bin'),
	readFileSync('static/sky-fe54ce324cc61e7c241e3d700d385a78fa50379faf46760727b6e2bbe25c4cbe.bin'),
	stars,
	readFileSync('scripts/phase11/ranges.bin')
);
