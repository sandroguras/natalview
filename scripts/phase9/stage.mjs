import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
// Separate installation outside the repository prevents ancestor package resolution.
const root = mkdtempSync(join(tmpdir(), 'natal9-'));
console.log(root);
writeFileSync('.cache/stage9.txt', root);
const save = (f, data) => writeFileSync(join(root, f), data);
for (const path of [
	'.tool-versions',
	'src',
	'static',
	'svelte.config.js',
	'tsconfig.json',
	'LICENSE',
	'scripts/phase6',
	'scripts/phase7',
	'scripts/phase8',
	'scripts/phase9',
	'mockups/time-explorer'
]) {
	cpSync(path, join(root, path), {
		recursive: true,
		filter: (f) =>
			!['sweph', 'time-explorer.html', 'ephemeris.ts', 'browserEngine.ts', 'sizuste.ts'].includes(basename(f))
	});
}
mkdirSync(join(root, '.cache'));
for (const name of ['sky9.bin', 'stars8.json']) cpSync('.cache/' + name, join(root, '.cache', name));
const bytes = readFileSync('.cache/sky9.bin');
const hash = createHash('sha256').update(bytes).digest('hex');
assert(readFileSync('scripts/phase9/runtime.mjs', 'utf8').includes(hash));
save('static/sky-' + hash + '.bin', bytes);
// Begin one fixed, same-origin download during hydration only when the app
// has already recognized a chart link. Consume its promise once in runtime.
const mark = "document.documentElement.setAttribute('data-chart-link', '');";
const template = readFileSync('src/app.html', 'utf8');
assert(template.includes(mark));
save(
	'src/app.html',
	template.replace(
		mark,
		mark +
			`
window.natalSkyDownload=fetch('/sky-${hash}.bin').then(function(r){return r.ok?r.arrayBuffer():null;}).catch(function(){return null;});`
	)
);
save('scripts/phase9/server-data.mjs', 'export default ' + JSON.stringify(bytes.toString('base64')));
save('src/lib/astro/ephemeris.js', "export * from '../../../scripts/phase9/runtime.mjs';");
save(
	'vite.config.js',
	`import {sveltekit} from '@sveltejs/kit/vite';
export default {plugins:[{name:'no-swiss',enforce:'pre',resolveId(id){if(id.includes('swisseph-wasm'))this.error('Swiss import');}},sveltekit()]};`
);
const pkg = JSON.parse(readFileSync('package.json')),
	lock = JSON.parse(readFileSync('package-lock.json'));
delete pkg.dependencies['swisseph-wasm'];
delete lock.packages[''].dependencies['swisseph-wasm'];
delete lock.packages['node_modules/swisseph-wasm'];
pkg.scripts.predev = pkg.scripts.prebuild = 'node mockups/time-explorer/build.mjs static/time-explorer.html --phase9';
save('package.json', JSON.stringify(pkg));
save('package-lock.json', JSON.stringify(lock));
execFileSync('npm', ['ci', '--offline', '--no-audit', '--no-fund'], { cwd: root, stdio: 'inherit' });
assert(!existsSync(join(root, 'node_modules/swisseph-wasm')));
