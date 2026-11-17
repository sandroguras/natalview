import { getDb } from '$lib/server/db/db';
import { billingSettings, getStripe } from '$lib/server/billing/stripe';
import { handleWebhook } from '$lib/server/billing/webhook';
import { BillingNotConfiguredError, isNotConfigured } from '$lib/server/notConfigured';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/** Stripe's server calls this, not a visitor: no session, never prerendered. The signature is the proof. */
export const prerender = false;

export const POST: RequestHandler = async ({ request }) => {
	try {
		const secret = billingSettings().webhookSecret;
		if (!secret) throw new BillingNotConfiguredError('STRIPE_WEBHOOK_SECRET is not set');
		const raw = await request.text();
		return await handleWebhook(raw, request.headers.get('stripe-signature'), { stripe: getStripe(), db: await getDb(), secret });
	} catch (e) {
		if (isNotConfigured(e)) {
			return json({ error: 'unavailable' }, { status: 503, headers: { 'cache-control': 'private, no-store' } });
		}
		throw e;
	}
};
