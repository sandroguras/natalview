import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { asteroids } from 'sizuste-ephemeris/stellar';
export function optionalTables(directory) {
	const target = join(directory, 'sizuste-16');
	mkdirSync(target, { recursive: true });
	const manifest = {};
	for (const name of [
		'orientation.bin',
		'orbits.json',
		'orbits.bin',
		'limbs.bin',
		'lunar.bin',
		'stars.json',
		'stellar.bin',
		...Object.keys(asteroids).map((n) => 'minor-' + n + '.bin')
	]) {
		const data = readFileSync(new URL(import.meta.resolve('sizuste-ephemeris/data/' + name)));
		const hash = createHash('sha256').update(data).digest('hex');
		const file = hash + '.' + name.split('.').at(-1);
		writeFileSync(join(target, file), data);
		manifest[name] = file;
	}
	return manifest;
}
