import { describe, expect, it } from 'vitest';
import { formatOffset, resolveBirthTime, type BirthTimeInput } from './resolve';

const base: BirthTimeInput = { date: '2000-01-01', time: '12:00', tz: 'Europe/London', lon: -0.1278 };
const ok = (input: Partial<BirthTimeInput>) => {
	const r = resolveBirthTime({ ...base, ...input });
	if (r.status !== 'ok') throw new Error(`expected ok, got ${r.status}`);
	return r;
};

describe('resolveBirthTime', () => {
	it('applies Moscow summer time in 1987', () => {
		const r = ok({ date: '1987-07-14', time: '15:20', tz: 'Europe/Moscow', lon: 37.6173 });
		expect(r.offsetMinutes).toBe(240);
		expect(r.dst).toBe(true);
		expect(r.utcIso).toBe('1987-07-14T11:20:00Z');
	});

	it('moves to the previous UT day just after local midnight', () => {
		const r = ok({ date: '1990-03-10', time: '00:30', tz: 'Europe/Moscow', lon: 37.6173 });
		expect(r.utcIso).toBe('1990-03-09T21:30:00Z');
	});

	it('reports a spring-forward gap with the first valid time', () => {
		const r = resolveBirthTime({ ...base, date: '2021-03-14', time: '02:30', tz: 'America/New_York', lon: -74.006 });
		expect(r).toEqual({ status: 'gap', suggestedTime: '03:00' });
	});

	it('reports a fall-back overlap with both offsets', () => {
		const r = resolveBirthTime({ ...base, date: '2021-11-07', time: '01:30', tz: 'America/New_York', lon: -74.006 });
		expect(r).toEqual({ status: 'overlap', earlierOffsetMinutes: -240, laterOffsetMinutes: -300 });
	});

	it('resolves an overlap once the later offset is chosen', () => {
		const r = ok({ date: '2021-11-07', time: '01:30', tz: 'America/New_York', lon: -74.006, overlap: 'later' });
		expect(r.offsetMinutes).toBe(-300);
		expect(r.utcIso).toBe('2021-11-07T06:30:00Z');
	});

	it('uses local mean time from the longitude before standard time existed', () => {
		const r = ok({ date: '1880-06-01', time: '12:00', tz: 'Europe/Paris', lon: 2.3522 });
		expect(r.lmt).toBe(true);
		expect(r.offsetMinutes).toBe(9);
	});

	it('flags dates before 1970', () => {
		const r = ok({ date: '1960-01-01', time: '12:00', tz: 'Asia/Kolkata', lon: 88.3639 });
		expect(r.pre1970).toBe(true);
		expect(r.offsetMinutes).toBe(330);
	});

	it('lets a manual offset win over the zone', () => {
		const r = ok({ date: '1987-07-14', time: '15:20', tz: 'Europe/Moscow', lon: 37.6173, offsetOverrideMinutes: 180 });
		expect(r.offsetMinutes).toBe(180);
		expect(r.utcIso).toBe('1987-07-14T12:20:00Z');
	});

	it('resolves an unknown time at local noon', () => {
		const r = ok({ time: null });
		expect(r.timeKnown).toBe(false);
		expect(r.utcIso).toBe('2000-01-01T12:00:00Z');
	});

	it('gives the J2000 Julian day for 2000-01-01 12:00 UT', () => expect(ok({}).jdUT).toBe(2451545));

	it('refuses years outside 1800–2399', () => expect(resolveBirthTime({ ...base, date: '1750-01-01' })).toEqual({ status: 'out-of-range' }));
	it('notes limited testing for the 1800s', () => expect(ok({ date: '1850-06-01' }).yearNote).toBe('limited-testing'));
	it('notes nothing for 2000', () => expect(ok({}).yearNote).toBe('none'));
});

describe('formatOffset', () => {
	it('formats negative offsets with a minus sign', () => expect(formatOffset(-300)).toBe('UTC−05:00'));
	it('formats positive offsets', () => expect(formatOffset(240)).toBe('UTC+04:00'));
	it('keeps half hours', () => expect(formatOffset(330)).toBe('UTC+05:30'));
});

describe('historic mean times and seconds', () => {
	it('uses Paris Mean Time, not Lyon local mean time, after 1891', () => {
		const r = ok({ date: '1905-07-01', time: '12:00', tz: 'Europe/Paris', lon: 4.8357 });
		expect(r.lmt).toBe(false);
		expect(r.offsetSeconds).toBe(561);
	});
	it('uses Dublin Mean Time for Cork in 1910', () => {
		const r = ok({ date: '1910-07-01', time: '12:00', tz: 'Europe/Dublin', lon: -8.4706 });
		expect(r.lmt).toBe(false);
		expect(r.offsetSeconds).toBe(-1521);
	});
	it('keeps the seconds of a historic offset', () => {
		const r = ok({ date: '1900-07-01', time: '12:00', tz: 'Asia/Kolkata', lon: 88.3639 });
		expect(r.utcIso).toBe('1900-07-01T06:38:50Z');
	});
	it('keeps the seconds of local mean time', () => {
		const r = ok({ date: '1880-06-01', time: '12:00', tz: 'Europe/Paris', lon: 2.3522 });
		expect(r.offsetSeconds).toBe(565);
	});
	it('never treats UTC as local mean time', () => {
		const r = ok({ date: '1950-01-01', time: '12:00', tz: 'Etc/UTC', lon: 30 });
		expect(r.lmt).toBe(false);
		expect(r.offsetSeconds).toBe(0);
	});
});

describe('formatOffsetSeconds', () => {
	it('shows seconds when there are any', async () => {
		const { formatOffsetSeconds } = await import('./resolve');
		expect(formatOffsetSeconds(561)).toBe('UTC+00:09:21');
		expect(formatOffsetSeconds(-1521)).toBe('UTC−00:25:21');
		expect(formatOffsetSeconds(14400)).toBe('UTC+04:00');
	});
});
