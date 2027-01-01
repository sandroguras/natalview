import { cpSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
const root = mkdtempSync(join(tmpdir(), 'swiss9-'));
writeFileSync('.cache/control9.txt', root);
for (const file of [
	'.tool-versions',
	'src',
	'static',
	'svelte.config.js',
	'tsconfig.json',
	'vite.config.ts',
	'package.json',
	'package-lock.json',
	'LICENSE',
	'scripts/copy-sweph.mjs',
	'scripts/sweph-version.mjs',
	'mockups/time-explorer'
]) {
	cpSync(file, join(root, file), {
		recursive: true,
		filter: (f) => !['sweph', 'time-explorer.html'].includes(basename(f))
	});
}
const original = execFileSync('git', ['show', '525e93d^:src/lib/astro/ephemeris.ts'], { encoding: 'utf8' });
writeFileSync(
	join(root, 'src/lib/astro/ephemeris.ts'),
	original +
		`
export {initEphemeris as initCharts,initEphemeris as initNatal};
export const positionsFor=()=>bodyPosition;
export async function preparePositionsFor(){await initEphemeris();return bodyPosition;}
`
);
for (const args of [
	['ci', '--offline', '--no-audit', '--no-fund'],
	['run', 'build']
])
	execFileSync('npm', args, { cwd: root, stdio: 'inherit' });
