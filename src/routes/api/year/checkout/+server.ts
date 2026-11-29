import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { loadMessages } from '$lib/i18n';
import { isLocale, pagePath, type Locale } from '$lib/i18n/locales';
import { parseReadingRequest } from '$lib/server/reading/validate';
import { chartKey, createCheckout } from '$lib/server/year/stripe';
import type { RequestHandler } from './$types';

/** Not prerendered: starts a Stripe Checkout for "Your 2027". */
export const prerender = false;

const json = (status: number, body: Record<string, string>) =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/**
 * Takes the same body as a "Your 2027" January request (the chart, so the purchase is tied to it; never a birth date
 * or a name) and answers with the Checkout page's address. The buyer comes back to the page in their language.
 */
export const POST: RequestHandler = async ({ request, url }) => {
	const raw = await request.text();
	if (raw.length > 32_000) return json(400, { error: 'bad_request' });
	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		return json(400, { error: 'bad_request' });
	}
	const req = parseReadingRequest(body);
	if (!req || req.mode !== 'year') return json(400, { error: 'bad_request' });
	const locale: Locale = isLocale(req.locale) ? req.locale : 'en';
	const returnTo = `${url.origin}${pagePath(locale, 'home')}`;
	const key = env.STRIPE_SECRET_KEY;
	if (!key) {
		// A local copy without Stripe: straight back, as if paid, with the stand-in session the reading endpoint takes.
		return dev ? json(200, { url: `${returnTo}?paid=dev_paid` }) : json(503, { error: 'unavailable' });
	}
	const m = await loadMessages(locale);
	try {
		const checkout = await createCheckout(key, { returnTo, chartKey: chartKey(req.chart, key), name: m.year.product, description: m.year.productLine });
		return json(200, { url: checkout });
	} catch (err) {
		console.error('year: checkout', (err as Error)?.message);
		return json(503, { error: 'unavailable' });
	}
};
