import { getDb } from '$lib/server/db/db';
import { isNotConfigured } from '$lib/server/notConfigured';
import { json, type RequestEvent } from '@sveltejs/kit';
import { handleBilling, type BillingAction } from './handle';
import { billingSettings, getStripe } from './stripe';

/** Every billing answer is one visitor's own: never kept by a browser or a cache on the way. */
const reply = (body: unknown, status: number) => json(body, { status, headers: { 'cache-control': 'private, no-store' } });

/** A request body larger than this is not one of ours. */
const MAX_BODY = 4 * 1024;

/**
 * The shared body of the four billing routes (checkout, portal, sync, status). hooks.server.ts has set locals.user;
 * the database, Stripe and the trusted origins are only opened for a signed-in visitor, and a server that isn't set
 * up for billing answers 503 `unavailable`.
 */
export async function billingRoute(action: BillingAction, event: RequestEvent): Promise<Response> {
	const { locals, request, url } = event;
	if (!locals.user) return reply({ error: 'sign_in' }, 401);
	let body: unknown;
	if (action === 'checkout' || action === 'portal') {
		const text = await request.text();
		if (text.length > MAX_BODY) return reply({ error: 'bad_request' }, 400);
		try {
			body = JSON.parse(text);
		} catch {
			/* left undefined: handleBilling answers 400 */
		}
	}
	try {
		// Loaded here: it is the list Better Auth is given, and only a signed-in request gets this far.
		const { trustedOrigins } = await import('$lib/server/auth/auth');
		const { status, body: out } = await handleBilling(
			action,
			{ user: locals.user, origin: url.origin, body },
			{ db: await getDb(), stripe: getStripe, settings: billingSettings, origins: trustedOrigins() }
		);
		return reply(out, status);
	} catch (e) {
		if (!isNotConfigured(e)) {
			// The kind of failure only: Stripe's messages name customers and objects.
			const { code, statusCode } = e as { code?: unknown; statusCode?: unknown };
			console.error('billing route', action, (e as Error)?.name, code, statusCode);
		}
		return reply({ error: 'unavailable' }, 503);
	}
}
