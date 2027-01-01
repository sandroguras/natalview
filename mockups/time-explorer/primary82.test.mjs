// primary82.test.mjs
// Not executed by the author: no shell was available in the authoring session.
import test from 'node:test';
import assert from 'node:assert/strict';
import { primary82, zodiac82 } from './primary82.mjs';

const RAD = Math.PI / 180;
const BIRTH = 2451545;
const YEAR = 365.2422;
const NAIBOD = 0.98564736;

const run = (overrides = {}) =>
	primary82({
		birth: BIRTH,
		lat: 0,
		ramc: 0,
		bodies: [{ id: 0, ra: 0, dec: 0 }],
		key: 'ptolemy',
		...overrides
	});

const near = (actual, expected, tolerance = 1e-8) =>
	assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${actual} to be within ${tolerance} of ${expected}`);

const label = (e) => `${e.id} ${e.angle} ${e.direction}`;

test('finds direct and converse arcs at the equator, sorted by date', () => {
	const { events, polar } = run({ ramc: 90, bodies: [{ id: 3, ra: 100, dec: 0 }] });
	assert.deepEqual(events.map(label), ['3 MC direct', '3 AC converse', '3 DC direct']);
	[10, 80, 100].forEach((arc, i) => {
		near(events[i].arc, arc);
		near(events[i].age, arc);
		near(events[i].jd, BIRTH + arc * YEAR, 1e-5);
	});
	assert.deepEqual(polar, []);
});

test('applies declination and geographic latitude in both hemispheres', () => {
	const dec = Math.atan(0.5) / RAD;
	for (const [lat, semiArc] of [
		[45, 120],
		[-45, 60]
	]) {
		const { events } = run({ lat, bodies: [{ id: 1, ra: 0, dec }] });
		const ac = events.find((e) => e.angle === 'AC');
		const dc = events.find((e) => e.angle === 'DC');
		assert.equal(ac.direction, 'converse');
		assert.equal(dc.direction, 'direct');
		near(ac.arc, semiArc);
		near(dc.arc, semiArc);
		assert.ok(ac.age <= 120 && dc.age <= 120);
	}
});

test('uses the Naibod rate for ages and for the 120-year limit', () => {
	const bodies = [{ id: 2, ra: 10, dec: 0 }];
	const mc = run({ bodies, key: 'naibod' }).events.find((e) => e.angle === 'MC');
	near(mc.arc, 10);
	near(mc.age, 10 / NAIBOD);
	near(mc.jd, BIRTH + (10 / NAIBOD) * YEAR, 1e-5);

	const far = [{ id: 2, ra: 119, dec: 0 }];
	assert.ok(run({ bodies: far }).events.some((e) => e.angle === 'MC'));
	assert.ok(!run({ bodies: far, key: 'naibod' }).events.some((e) => e.angle === 'MC'));
});

test('includes exactly 120 years and excludes anything beyond it', () => {
	const mc = (ra) => run({ bodies: [{ id: 0, ra, dec: 0 }] }).events.find((e) => e.angle === 'MC');
	assert.equal(mc(120).age, 120);
	assert.equal(mc(120.001), undefined);
	assert.equal(mc(240).direction, 'converse');
	assert.equal(mc(240).age, 120);
	assert.equal(mc(239.999), undefined);
});

test('returns one direct event for a zero arc at every angle', () => {
	for (const ramc of [0, 10.1, 359.9]) {
		for (const [angle, offset] of [
			['MC', 0],
			['IC', 180],
			['AC', 90],
			['DC', -90]
		]) {
			const { events } = run({ ramc, bodies: [{ id: 0, ra: ramc + offset, dec: 0 }] });
			const hits = events.filter((e) => e.angle === angle);
			assert.equal(hits.length, 1);
			assert.equal(hits[0].direction, 'direct');
			assert.equal(hits[0].arc, 0);
			assert.equal(hits[0].age, 0);
			assert.equal(hits[0].jd, BIRTH);
		}
	}
});

test('crosses the 0/360 boundary and accepts unnormalized degrees', () => {
	const forward = run({ ramc: 355, bodies: [{ id: 0, ra: 5, dec: 0 }] });
	const backward = run({ ramc: 5, bodies: [{ id: 0, ra: 355, dec: 0 }] });
	const f = forward.events.find((e) => e.angle === 'MC');
	const b = backward.events.find((e) => e.angle === 'MC');
	assert.equal(f.direction, 'direct');
	assert.equal(b.direction, 'converse');
	near(f.arc, 10);
	near(b.arc, 10);
	assert.deepEqual(run({ ramc: -5, bodies: [{ id: 0, ra: 365, dec: 0 }] }), forward);
});

test('reports polar and tangent bodies while keeping meridian events', () => {
	for (const [lat, dec] of [
		[60, 30],
		[60, -30],
		[-60, 30],
		[70, 25],
		[90, 0],
		[-90, 10],
		[0, 90]
	]) {
		const { events, polar } = run({ lat, bodies: [{ id: 7, ra: 20, dec }] });
		assert.deepEqual(polar, [7]);
		assert.deepEqual(events.map(label), ['7 MC direct']);
	}
	const ic = run({ lat: 80, bodies: [{ id: 7, ra: 200, dec: 20 }] });
	assert.deepEqual(ic.events.map(label), ['7 IC direct']);
});

test('keeps rise and set just inside the tangent and separates mixed bodies', () => {
	const { events, polar } = run({
		lat: 60,
		bodies: [
			{ id: 4, ra: 0, dec: 30 },
			{ id: 5, ra: 0, dec: -29.999 }
		]
	});
	assert.deepEqual(polar, [4]);
	assert.deepEqual(
		events
			.filter((e) => e.id === 5)
			.map((e) => e.angle)
			.sort(),
		['AC', 'DC', 'MC']
	);
});

test('directed RAMC puts the body on the named angle', () => {
	const ramc = 137.25;
	let horizonEvents = 0;
	for (const lat of [-52, -10, 0, 33, 64]) {
		for (const dec of [-23, -5, 0, 12, 23]) {
			for (let ra = 0; ra < 360; ra += 45) {
				const { events } = run({ lat, ramc, bodies: [{ id: 6, ra, dec }] });
				for (const e of events) {
					const directed = ramc + (e.direction === 'direct' ? e.arc : -e.arc);
					const h = (directed - ra) * RAD;
					if (e.angle === 'MC') near(Math.cos(h), 1);
					else if (e.angle === 'IC') near(Math.cos(h), -1);
					else {
						horizonEvents += 1;
						const sinAltitude =
							Math.sin(lat * RAD) * Math.sin(dec * RAD) +
							Math.cos(lat * RAD) * Math.cos(dec * RAD) * Math.cos(h);
						near(sinAltitude, 0);
						// A negative hour angle is east of the meridian, so the body is rising.
						assert.ok(e.angle === 'AC' ? Math.sin(h) < 0 : Math.sin(h) > 0);
					}
				}
			}
		}
	}
	assert.ok(horizonEvents > 0);
});

test('sorts by date and keeps input order for ties', () => {
	const { events } = run({
		bodies: [
			{ id: 9, ra: 30, dec: 0 },
			{ id: 1, ra: 30, dec: 0 },
			{ id: 4, ra: 5, dec: 0 }
		]
	});
	for (let i = 1; i < events.length; i += 1) assert.ok(events[i - 1].jd <= events[i].jd);
	assert.deepEqual(
		events.filter((e) => e.angle === 'MC').map((e) => e.id),
		[4, 9, 1]
	);
});

test('accepts no bodies and does not mutate its input', () => {
	assert.deepEqual(run({ bodies: [] }), { events: [], polar: [] });
	const bodies = [{ id: 0, ra: 370, dec: 5 }];
	const before = structuredClone(bodies);
	run({ bodies });
	assert.deepEqual(bodies, before);
});

test('rejects invalid input', () => {
	const body = { id: 0, ra: 0, dec: 0 };
	for (const overrides of [
		{ birth: NaN },
		{ birth: '2451545' },
		{ lat: 90.01 },
		{ lat: -91 },
		{ lat: undefined },
		{ ramc: Infinity },
		{ key: 'solar' },
		{ key: undefined },
		{ key: 'toString' },
		{ bodies: null },
		{ bodies: [null] },
		{ bodies: [{ ...body, id: -1 }] },
		{ bodies: [{ ...body, id: 10 }] },
		{ bodies: [{ ...body, id: 1.5 }] },
		{ bodies: [{ ...body, id: '1' }] },
		{ bodies: [{ ...body, ra: NaN }] },
		{ bodies: [{ ...body, dec: 91 }] },
		{ bodies: [body, body] }
	]) {
		assert.throws(() => run(overrides), /must|duplicate/);
	}
	assert.throws(() => primary82(), TypeError);
	assert.throws(() => primary82(null), TypeError);
});

test('converts zodiacal longitude at the cardinal points', () => {
	const e = 23.4392911;
	for (const [lon, ra, dec] of [
		[0, 0, 0],
		[90, 90, e],
		[180, 180, 0],
		[270, 270, -e],
		[360, 0, 0],
		[-90, 270, -e]
	]) {
		const point = zodiac82(lon, e);
		near(point.ra, ra);
		near(point.dec, dec);
	}
});

test('converts intermediate longitudes and satisfies the ecliptic equation', () => {
	const e = 23.4392911;
	const taurus = zodiac82(30, e);
	near(taurus.ra, 27.91, 0.01);
	near(taurus.dec, 11.472, 0.01);
	for (let lon = 7; lon < 360; lon += 11) {
		const { ra, dec } = zodiac82(lon, e);
		assert.ok(ra >= 0 && ra < 360);
		// Zero ecliptic latitude implies tan(dec) = tan(obliquity) * sin(ra).
		near(Math.tan(dec * RAD), Math.tan(e * RAD) * Math.sin(ra * RAD));
		near(Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(lon * RAD));
	}
});

test('zodiac82 handles zero obliquity and rejects invalid input', () => {
	const point = zodiac82(123, 0);
	near(point.ra, 123);
	near(point.dec, 0);
	assert.throws(() => zodiac82(NaN, 23), TypeError);
	assert.throws(() => zodiac82('30', 23), TypeError);
	assert.throws(() => zodiac82(30, undefined), TypeError);
	assert.throws(() => zodiac82(30, -1), RangeError);
	assert.throws(() => zodiac82(30, 91), RangeError);
});
