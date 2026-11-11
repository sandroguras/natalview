// The chart endpoint's logic, apart from SvelteKit so it can be tested directly.
// Birth data arrives only in the POST body; nothing about it is stored or logged.
import { timingSafeEqual } from 'node:crypto';
import { initEphemeris } from '$lib/astro/ephemeris';
import { computeChart, parseChartRequest } from './compute';

export const MAX_BODY_CHARS = 2000;

export const json = (status: number, body: unknown) =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/** True when the header is `Bearer <key>`. Compared in constant time; an unset key never matches. */
export function authorized(header: string | null, key: string): boolean {
	if (!key || header === null) return false;
	const a = Buffer.from(header);
	const b = Buffer.from(`Bearer ${key}`);
	return a.length === b.length && timingSafeEqual(a, b);
}

/** Only the kind of failure: an error's message could echo the request. */
export const logFailure = (where: string, err: unknown) => console.error(`chart api: ${where}`, (err as Error)?.constructor?.name);

export async function handleChart(raw: string, auth: string | null, deps: { key: string; origin: string }): Promise<Response> {
	if (!authorized(auth, deps.key)) return json(401, { error: 'unauthorized' });
	if (raw.length > MAX_BODY_CHARS) return json(400, { error: 'bad_request' });
	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		return json(400, { error: 'bad_request' });
	}
	const req = parseChartRequest(body);
	if (!req) return json(400, { error: 'bad_request' });
	try {
		await initEphemeris();
		return json(200, computeChart(req, deps.origin));
	} catch (err) {
		logFailure('compute', err);
		return json(500, { error: 'unavailable' });
	}
}
