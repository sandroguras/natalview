// "Your 2027": the months worked out on the page, the request checks, the prompt, the payment gate and Stripe calls.
import { beforeAll, describe, expect, it } from 'vitest';
import { transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { chartPayload } from '$lib/reading/payload';
import type { ReadingEvent, ReadingRequest } from '$lib/reading/types';
import { handleReading } from '$lib/server/reading/handle';
import type { Prompt } from '$lib/server/reading/prompt';
import { parseReadingRequest } from '$lib/server/reading/validate';
import { buildYearPrompt, YEAR_MODEL } from '$lib/server/reading/yearPrompt';
import { chartKey, createCheckout, yearAccess } from '$lib/server/year/stripe';
import en from '$lib/i18n/messages/en';
import ru from '$lib/i18n/messages/ru';
import { yearIcs } from './export';
import { yearMonths, type YearMonth } from './months';

type YearRequest = Extract<ReadingRequest, { mode: 'year' }>;

let months: YearMonth[];
let req: YearRequest;
beforeAll(async () => {
	await initEphemeris();
	const chart = transitTestChart(true);
	months = yearMonths(chart);
	req = { mode: 'year', locale: 'en', chart: chartPayload(chart), year: months[0].payload };
});

describe('yearMonths', () => {
	it('works out twelve months in order, each inside its own month', () => {
		expect(months.map((m) => m.month)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
		expect(months[0].start).toBe(julianDayUT(2027, 1, 1, 0));
		for (const m of months) {
			for (const l of [m.newMoon, m.fullMoon]) if (l) expect(l.jd >= m.start && l.jd < m.end).toBe(true);
			for (const t of m.transits) for (const x of t.exact) expect(x >= m.start && x < m.end).toBe(true);
		}
	});
	it('finds a New and a Full Moon in nearly every month (13 of each a year at most)', () => {
		expect(months.filter((m) => m.newMoon).length).toBeGreaterThanOrEqual(11);
		expect(months.filter((m) => m.fullMoon).length).toBeGreaterThanOrEqual(11);
	});
	it('sends no date: the payload holds the month number, positions, contacts and lunations only', () => {
		const p = months[5].payload;
		expect(Object.keys(p).sort()).toEqual(['contacts', 'fullMoon', 'month', 'newMoon', 'transits']);
		expect(JSON.stringify(p)).not.toMatch(/20\d\d-\d\d|"jd"|"start"|"end"/);
		expect(p.transits).toHaveLength(10);
	});
	it('passes the request checks it is meant for', () => {
		for (const m of months) expect(parseReadingRequest({ ...req, year: m.payload })).not.toBeNull();
	});
});

describe('year request checks', () => {
	it('takes a Checkout session id, and refuses anything else in its place', () => {
		expect(parseReadingRequest({ ...req, session: 'cs_test_a1B2c3D4e5F6g7' })).not.toBeNull();
		expect(parseReadingRequest({ ...req, session: 'cs_test_a1;drop' })).toBeNull();
		expect(parseReadingRequest({ ...req, session: 42 })).toBeNull();
	});
	it('refuses a month outside 1 to 12 and an extra field', () => {
		expect(parseReadingRequest({ ...req, year: { ...req.year, month: 13 } })).toBeNull();
		expect(parseReadingRequest({ ...req, year: { ...req.year, day: 4 } })).toBeNull();
		expect(parseReadingRequest({ ...req, topic: 'love' })).toBeNull();
	});
});

describe('buildYearPrompt', () => {
	it('names the month, forbids dates, and goes to the stronger model', () => {
		const p = buildYearPrompt({ ...req, year: months[2].payload });
		expect(p.model).toBe(YEAR_MODEL);
		expect(p.system).toContain('March 2027');
		expect(p.system).toContain('Never write a day number or a date');
		expect(p.user).toContain('LUNATIONS');
	});
});

const reading = JSON.stringify({ sections: [{ heading: 'H', basis: [], paragraphs: ['P'], strengths: [], watchOut: [] }], summary: 'S' });
const deps = (year?: () => Promise<'ok' | 'unpaid' | 'full'>) => {
	const calls: Prompt[] = [];
	return {
		calls,
		d: {
			off: false,
			signal: new AbortController().signal,
			stream: async function* (p: Prompt) {
				calls.push(p);
				yield reading;
			},
			year
		}
	};
};
const events = async (r: Response): Promise<ReadingEvent[]> => (await r.text()).trim().split('\n').map((l) => JSON.parse(l));

describe('the payment gate', () => {
	it('writes January for free, with no session', async () => {
		const { d, calls } = deps();
		const r = await handleReading(JSON.stringify(req), d);
		expect(r.status).toBe(200);
		expect((await events(r)).at(-1)).toEqual({ t: 'end' });
		expect(calls[0].model).toBe(YEAR_MODEL);
	});
	it('asks for payment for any other month without a session, and never calls the model', async () => {
		const { d, calls } = deps(async () => 'ok');
		const r = await handleReading(JSON.stringify({ ...req, year: months[1].payload }), d);
		expect(r.status).toBe(402);
		expect(calls).toHaveLength(0);
	});
	it('answers 402 for an unpaid session and 403 for a purchase already used for two charts', async () => {
		const body = JSON.stringify({ ...req, year: months[1].payload, session: 'cs_test_a1B2c3D4e5' });
		expect((await handleReading(body, deps(async () => 'unpaid').d)).status).toBe(402);
		expect((await handleReading(body, deps(async () => 'full').d)).status).toBe(403);
		expect((await handleReading(body, deps(async () => 'ok').d)).status).toBe(200);
	});
	it('says unavailable when Stripe cannot be asked', async () => {
		const body = JSON.stringify({ ...req, year: months[1].payload, session: 'cs_test_a1B2c3D4e5' });
		const r = await handleReading(body, deps(async () => Promise.reject(new Error('down'))).d);
		expect(r.status).toBe(503);
	});
});

/** A fake Stripe: answers by path, records every call. */
function fakeStripe(session: Record<string, unknown>) {
	const calls: { url: string; method: string; body: string }[] = [];
	const f = (async (url: string, init: RequestInit) => {
		calls.push({ url, method: init.method ?? 'GET', body: String(init.body ?? '') });
		if (url.includes('/checkout/sessions/') ) return new Response(JSON.stringify(session));
		if (url.endsWith('/checkout/sessions')) return new Response(JSON.stringify({ url: 'https://checkout.stripe.com/c/pay/x' }));
		return new Response('{}');
	}) as unknown as typeof fetch;
	return { f, calls };
}

describe('Stripe', () => {
	it('starts a $9 Checkout that comes back to the page without the chart, and ties it to the chart key', async () => {
		const { f, calls } = fakeStripe({});
		const url = await createCheckout('sk_test_x', { returnTo: 'https://natalview.com/ru/', chartKey: 'k1', name: 'N', description: 'D' }, f);
		expect(url).toBe('https://checkout.stripe.com/c/pay/x');
		const body = decodeURIComponent(calls[0].body);
		expect(body).toContain('[unit_amount]=900');
		expect(body).toContain('success_url=https://natalview.com/ru/?paid={CHECKOUT_SESSION_ID}');
		expect(body).toContain('payment_intent_data[metadata][charts]=k1');
		expect(body).not.toContain('#');
	});
	it('lets the bought chart in, adds one more, and refuses a third', async () => {
		const paid = (charts: string) => ({ payment_status: 'paid', payment_intent: { id: 'pi_1', status: 'succeeded', metadata: { charts } } });
		expect(await yearAccess('sk', 'cs_test_aaaaaaaa1', 'k1', fakeStripe(paid('k1')).f)).toBe('ok');
		const second = fakeStripe(paid('k1'));
		expect(await yearAccess('sk', 'cs_test_aaaaaaaa2', 'k2', second.f)).toBe('ok');
		expect(decodeURIComponent(second.calls[1].body)).toBe('metadata[charts]=k1,k2');
		expect(await yearAccess('sk', 'cs_test_aaaaaaaa3', 'k3', fakeStripe(paid('k1,k2')).f)).toBe('full');
		expect(await yearAccess('sk', 'cs_test_aaaaaaaa4', 'k1', fakeStripe({ payment_status: 'unpaid', payment_intent: null }).f)).toBe('unpaid');
	});
	it('keys a chart the same way every time, and differently for another chart, without the key showing positions', () => {
		const a = chartKey(req.chart, 'secret');
		expect(chartKey(req.chart, 'secret')).toBe(a);
		expect(chartKey(chartPayload(transitTestChart(false)), 'secret')).not.toBe(a);
		expect(a).toMatch(/^[0-9a-f]{24}$/);
	});
});

describe('calendar file', () => {
	it('is a calendar with an all-day entry per exact pass, beginning and lunation', () => {
		const ics = yearIcs(months, en, 'en');
		expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
		const n = months.reduce((s, m) => s + m.transits.reduce((k, t) => k + t.exact.length + (t.begins ? 1 : 0), 0) + (m.newMoon ? 1 : 0) + (m.fullMoon ? 1 : 0), 0);
		expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(n);
		expect(ics).toMatch(/DTSTART;VALUE=DATE:2027\d{4}/);
	});
	it('folds long lines at 75 bytes (Russian runs past it), and unfolds back to the same text', () => {
		const ics = yearIcs(months, ru, 'ru', 'Аня');
		const enc = new TextEncoder();
		expect(ics.split('\r\n').every((l) => enc.encode(l).length <= 75)).toBe(true);
		expect(ics.replace(/\r\n /g, '')).toContain('X-WR-CALNAME:' + ru.year.title + ' · Аня');
	});
});
