// "Your 2027" payments through Stripe Checkout, with plain HTTPS calls (no SDK). Nothing about a chart is stored:
// Stripe keeps, on the payment, only a keyed hash of each chart the purchase was used for (at most two: the buyer and
// one more person), which cannot be turned back into positions or a birth date without the site's key.
import { createHmac } from 'node:crypto';
import type { ChartPayload } from '$lib/reading/types';

export const YEAR_PRICE_CENTS = 900;
/** The buyer's chart and one more person's. */
export const YEAR_CHARTS = 2;

const API = 'https://api.stripe.com/v1';

type Fetch = typeof fetch;

/** A chart's key: the planets' and the Ascendant's places, rounded, keyed with the secret. Same chart, same key. */
export function chartKey(chart: ChartPayload, secret: string): string {
	const pts = chart.points
		.filter((p) => ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'asc'].includes(p.id))
		.map((p) => `${p.id}:${p.lon.toFixed(1)}`)
		.join('|');
	return createHmac('sha256', secret).update(`${chart.settings.zodiac}|${pts}`).digest('hex').slice(0, 24);
}

function form(params: Record<string, string>): string {
	return Object.entries(params)
		.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
		.join('&');
}

async function call(f: Fetch, key: string, method: 'GET' | 'POST', path: string, params?: Record<string, string>) {
	const res = await f(`${API}${path}`, {
		method,
		headers: { authorization: `Bearer ${key}`, ...(params ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
		body: params ? form(params) : undefined
	});
	if (!res.ok) throw new Error(`stripe ${res.status}`);
	return (await res.json()) as Record<string, unknown>;
}

export interface CheckoutInput {
	/** The page to come back to, without "#…" (birth data never goes to Stripe), e.g. "https://natalview.com/ru/". */
	returnTo: string;
	chartKey: string;
	/** The product's name and line as the buyer reads them on Stripe's page, in their language. */
	name: string;
	description: string;
}

/** A Checkout session for one "Your 2027"; returns the page to send the buyer to. */
export async function createCheckout(key: string, input: CheckoutInput, f: Fetch = fetch): Promise<string> {
	const back = input.returnTo;
	const session = await call(f, key, 'POST', '/checkout/sessions', {
		mode: 'payment',
		'line_items[0][quantity]': '1',
		'line_items[0][price_data][currency]': 'usd',
		'line_items[0][price_data][unit_amount]': String(YEAR_PRICE_CENTS),
		'line_items[0][price_data][product_data][name]': input.name,
		'line_items[0][price_data][product_data][description]': input.description,
		'payment_intent_data[metadata][charts]': input.chartKey,
		'metadata[product]': 'year-2027',
		locale: 'auto',
		submit_type: 'pay',
		success_url: `${back}?paid={CHECKOUT_SESSION_ID}`,
		cancel_url: `${back}?year=back`
	});
	if (typeof session.url !== 'string') throw new Error('stripe: no url');
	return session.url;
}

export type YearAccess = 'ok' | 'unpaid' | 'full';

/** Remembered answers for a little while, so twelve chapters don't ask Stripe twelve times. */
const recent = new Map<string, number>();
const REMEMBER_MS = 30 * 60_000;

/**
 * Whether this Checkout session paid for "Your 2027" and covers this chart: one of the charts already on the payment,
 * or a new one while there is room (it is added then).
 */
export async function yearAccess(key: string, sessionId: string, chart: string, f: Fetch = fetch): Promise<YearAccess> {
	const memo = `${sessionId}:${chart}`;
	const seen = recent.get(memo);
	if (seen && Date.now() - seen < REMEMBER_MS) return 'ok';
	const s = await call(f, key, 'GET', `/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=payment_intent`);
	const pi = s.payment_intent as { id?: string; status?: string; metadata?: Record<string, string> } | null;
	if (s.payment_status !== 'paid' || !pi?.id || pi.status !== 'succeeded') return 'unpaid';
	const charts = (pi.metadata?.charts ?? '').split(',').filter(Boolean);
	if (!charts.includes(chart)) {
		if (charts.length >= YEAR_CHARTS) return 'full';
		await call(f, key, 'POST', `/payment_intents/${encodeURIComponent(pi.id)}`, { 'metadata[charts]': [...charts, chart].join(',') });
	}
	recent.set(memo, Date.now());
	return 'ok';
}
