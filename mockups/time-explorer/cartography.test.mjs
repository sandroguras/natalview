import test from 'node:test';
import assert from 'node:assert/strict';
import { map16 } from './cartography.mjs';

const names = 'Sun Moon Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto'.split(' ');
const glyph = [...'☉☽☿♀♂♃♄♅♆♇'];
const colors = names.map((_, i) => '#a0b0c' + i);
const W = 800,
	H = 500,
	SCALE = (W - 24) / 360;

function canvas() {
	const log = [];
	const c = new Proxy(
		{},
		{
			get(state, key) {
				if (key in state) return state[key];
				if (key === 'createLinearGradient') return () => ({ addColorStop() {} });
				return (...args) => void log.push([key, ...args]);
			},
			set(state, key, value) {
				state[key] = value;
				log.push(['set', key, value]);
				return true;
			}
		}
	);
	return { c, log };
}

function draw(p = {}, options = {}, w = W, h = H) {
	const calls = { calc: [], build: [], distance: [] };
	const { c, log } = canvas();
	const core = {
		MAP_PLANETS: names,
		buildLines({ planets: bodies, gst }) {
			calls.build.push([bodies, gst]);
			return bodies.flatMap(({ planet, ra }) => [
				{
					planet,
					kind: 'mc',
					runs: [
						[
							{ lon: ra - gst, lat: -85 },
							{ lon: ra - gst, lat: 85 }
						]
					]
				},
				{
					planet,
					kind: 'ic',
					runs: [
						[
							{ lon: ra - gst + 180, lat: -85 },
							{ lon: ra - gst + 180, lat: 85 }
						]
					]
				}
			]);
		},
		lineDistance({ lat, lon: lng }, line) {
			calls.distance.push([line, lat, lng]);
			return { km: 100 * (names.indexOf(line.planet) + 1) + (line.kind === 'ic' ? 5000 : 0) };
		}
	};
	const sw = {
		sidtime: () => 6,
		calc_ut(...args) {
			calls.calc.push(args);
			return [90 + args[1] * 10, args[1]];
		}
	};
	map16(p, c, w, h, colors, {
		core,
		sw,
		glyph,
		names,
		land: [
			[
				[0, 0],
				[20, 0],
				[20, 20]
			]
		],
		moment: 2461000.5,
		selected: -1,
		hover7: -1,
		chartData: { lat: '', lng: '' },
		dark: true,
		...options
	});
	return { p, log, calls };
}
const lineHits = (p, i) => p.hits.filter((hit) => hit.r === 9 && hit.i === i);

test('passes equatorial positions and sidereal degrees to buildLines', () => {
	const { calls } = draw();
	assert.deepEqual(
		calls.calc,
		names.map((_, i) => [2461000.5, i, 2050])
	);
	assert.equal(calls.build.length, 1);
	assert.equal(calls.build[0][1], 90);
	assert.deepEqual(calls.build[0][0][2], { planet: 'Mercury', ra: 110, dec: 2 });
});

test('works with an empty pane and gives the canvas finite numbers', () => {
	for (const [w, h] of [
		[W, H],
		[320, 480]
	]) {
		const { p, log } = draw({}, {}, w, h);
		for (const [, ...args] of log)
			for (const value of args.flat()) if (typeof value === 'number') assert.ok(Number.isFinite(value));
		assert.ok(p.hits.length > names.length);
		for (const hit of p.hits) {
			assert.deepEqual(Object.keys(hit).sort(), ['i', 'r', 'text', 'x', 'y']);
			assert.ok(hit.x >= 0 && hit.x <= w && hit.y >= 0 && hit.y <= h && hit.r > 0);
			assert.ok(names[hit.i] && hit.text.startsWith(names[hit.i]));
		}
		assert.deepEqual(
			p.hits.slice(0, 10).map((hit) => hit.i),
			names.map((_, i) => i)
		);
	}
});

test('roll moves the map sideways', () => {
	const near = (p, x) => lineHits(p, 0).some((hit) => Math.abs(hit.x - x) < 0.01);
	assert.ok(near(draw().p, W / 2));
	const rolled = draw({ roll: 90 }).p;
	assert.ok(near(rolled, W / 2 + 90 * SCALE));
	assert.ok(!near(rolled, W / 2));
});

test('yaw moves a zoomed map vertically and 32 is the default', () => {
	const equator = (p) => {
		const { log } = draw(p);
		const at = log.findIndex(([key, name, value]) => key === 'set' && name === 'lineWidth' && value === 0.9);
		return log.slice(0, at).findLast(([key]) => key === 'moveTo')[2];
	};
	assert.equal(equator({ zoom: 3 }), equator({ zoom: 3, yaw: 32 }));
	assert.ok(equator({ zoom: 3, yaw: 40 }) > equator({ zoom: 3, yaw: 32 }));
});

test('a line across the date line does not streak over the map', () => {
	const core = {
		MAP_PLANETS: names,
		buildLines: () => [
			{
				planet: 'Sun',
				kind: 'asc',
				runs: [
					[
						{ lon: 170, lat: 0 },
						{ lon: -170, lat: 10 }
					]
				]
			}
		],
		lineDistance: () => 0
	};
	const hits = lineHits(draw({}, { core }).p, 0);
	assert.ok(hits.some((hit) => hit.x < W / 2) && hits.some((hit) => hit.x > W / 2));
	for (const hit of hits) assert.ok(Math.abs(hit.x - W / 2) >= 170 * SCALE - 0.01);
});

test('measures proximity only with coordinates, including zero', () => {
	const without = draw();
	assert.equal(without.calls.distance.length, 0);
	assert.match(without.p.list[0].text, /^Sun · RA 90\.0°/);
	assert.equal(draw({}, { chartData: { lat: '10', lng: '' } }).calls.distance.length, 0);

	const { p, calls } = draw({}, { chartData: { lat: '0', lng: '0' } });
	assert.equal(calls.distance.length, 20);
	assert.deepEqual(calls.distance[0].slice(1), [0, 0]);
	assert.deepEqual(p.list[0], { i: 0, text: 'Sun MC · 100 km from chart' });
	assert.equal(p.detail, 'Nearest line · Sun MC · 100 km from chart');
});

test('highlights the selected planet and lets hover take over', () => {
	const chartData = { lat: '40', lng: '-74' };
	const halos = (log) =>
		log.filter(([key, name, value]) => key === 'set' && name === 'lineWidth' && value === 8).length;
	assert.equal(halos(draw().log), 0);
	const chosen = draw({}, { selected: 3, chartData });
	assert.ok(halos(chosen.log) > 0);
	assert.match(chosen.p.detail, /^Venus MC · 400 km/);
	assert.match(draw({}, { selected: 3, hover7: 0, chartData }).p.detail, /^Sun MC/);
	assert.equal(halos(draw({}, { selected: 99 }).log), 0);
});

test('dark and light themes use different palettes', () => {
	const fills = (dark) => draw({}, { dark }).log.filter(([key, name]) => key === 'set' && name === 'fillStyle');
	const used = (dark, color) => fills(dark).some(([, , value]) => value === color);
	assert.ok(used(true, '#edc487') && !used(true, '#8a551d'));
	assert.ok(used(false, '#8a551d') && !used(false, '#edc487'));
});

test('rejects results that do not match the map line structure', () => {
	const run = (result) => () =>
		draw({}, { core: { MAP_PLANETS: names, buildLines: () => result, lineDistance: () => 0 } });
	assert.throws(run({}), /check lines\.ts/);
	assert.throws(run([{ planet: 'Sun', angle: 'MC', lng: 10 }]), /check lines\.ts/);
});
