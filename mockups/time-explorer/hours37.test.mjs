// hours37.test.mjs
// Written without file tools, so not yet run. Run: node --test hours37.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { hours37 } from './hours37.mjs';

const jd = (iso) => Date.parse(iso) / 86400000 + 2440587.5;
const iso = (time) => new Date(Math.round((time - 2440587.5) * 86400000)).toISOString().slice(0, 16);
const majors = (ticks) => ticks.filter((tick) => tick.label);
const labels = (ticks) => majors(ticks).map((tick) => tick.label);

test('30 hours at 1000px uses 3h labels and includes both edges', () => {
	const ticks = hours37(jd('2026-06-15T12:00Z'), 1.25, 1000, 'UTC');
	assert.deepEqual(labels(ticks), [
		'21:00',
		'00:00',
		'03:00',
		'06:00',
		'09:00',
		'12:00',
		'15:00',
		'18:00',
		'21:00',
		'00:00',
		'03:00'
	]);
	assert.equal(ticks[0].x, 0);
	assert.equal(ticks.at(-1).x, 1);
});

test('Nepal aligns to local midnight, not UTC hours', () => {
	const ticks = hours37(jd('2026-06-15T18:00Z'), 1.25, 1000, 'Asia/Kathmandu');
	assert.equal(iso(ticks.find((tick) => tick.label === '00:00').time), '2026-06-15T18:15');
});

test('spring change skips the missing hour', () => {
	const ticks = hours37(jd('2026-03-08T07:00Z'), 5.5 / 24, 540, 'America/New_York');
	assert.deepEqual(labels(ticks), ['00:00', '01:00', '03:00', '04:00', '05:00']);
});

test('autumn change keeps both repeated hours as separate ticks', () => {
	const ticks = hours37(jd('2026-11-01T06:00Z'), 5.5 / 24, 540, 'America/New_York');
	assert.deepEqual(labels(ticks), ['00:00', '01:00', '01:00', '02:00', '03:00']);
	const repeated = ticks.filter((tick) => tick.label === '01:00').map((tick) => iso(tick.time));
	assert.deepEqual(repeated, ['2026-11-01T05:00', '2026-11-01T06:00']);
});

test('a crowded repeated label stays hidden while the window pans', () => {
	for (const center of ['2026-10-25T01:00Z', '2026-10-25T06:30Z']) {
		const ticks = hours37(jd(center), 0.5, 500, 'Europe/Berlin');
		const second = ticks.find((tick) => iso(tick.time) === '2026-10-25T01:00');
		assert.equal(second?.label, '');
	}
});

test('order, bounds and spacing hold across zones, sizes and clock changes', () => {
	const cases = [
		['Asia/Kathmandu', '1986-01-01T00:00Z'],
		['Europe/Berlin', '2026-10-25T01:00Z'],
		['Australia/Lord_Howe', '2026-04-04T15:00Z'],
		['Pacific/Apia', '2011-12-30T10:00Z'],
		['America/New_York', '1883-11-18T17:00Z']
	];
	for (const [zone, at] of cases)
		for (const span of [1 / 24, 0.2, 0.5, 1.25])
			for (const width of [220, 777, 2200])
				for (const shift of [-0.4, 0, 0.4]) {
					const center = jd(at) + shift * span;
					const ticks = hours37(center, span, width, zone);
					assert.ok(ticks.length > 0);
					for (const tick of ticks) {
						assert.ok(tick.time >= center - span / 2 && tick.time <= center + span / 2);
						assert.ok(tick.x >= 0 && tick.x <= 1);
						assert.match(tick.label, /^(?:(?:[01]\d|2[0-3]):[0-5]\d)?$/);
					}
					for (const [list, gap] of [
						[ticks, 12],
						[majors(ticks), 44]
					])
						for (let i = 1; i < list.length; i++)
							assert.ok((list[i].x - list[i - 1].x) * width >= gap - 0.01, `${zone} ${span} ${width}`);
				}
});

test('playback makes no Intl calls once its days are cached', (t) => {
	const center = jd('2026-06-15T12:00Z');
	hours37(center, 1.25, 1000, 'Asia/Tokyo');
	const spy = t.mock.method(Intl.DateTimeFormat.prototype, 'formatToParts');
	for (let frame = 0; frame < 600; frame++) hours37(center + frame / 86400, 1.25, 1000, 'Asia/Tokyo');
	assert.equal(spy.mock.callCount(), 0);
});

test('an unmeasured panel returns no ticks', () => {
	assert.deepEqual(hours37(jd('2026-06-15T12:00Z'), 1, 0, 'UTC'), []);
	assert.deepEqual(hours37(Number.NaN, 1, 1000, 'UTC'), []);
});
