import type { Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';
import type { StripeLike } from './stripe';
import { syncCustomer } from './sync';

const HANDLED = new Set([
	'checkout.session.completed',
	'customer.subscription.created',
	'customer.subscription.updated',
	'customer.subscription.deleted'
]);

const reply = (status: number) => new Response(null, { status, headers: { 'cache-control': 'private, no-store' } });

/**
 * Verifies a Stripe webhook and, for the events that can change a plan, re-reads that customer from Stripe.
 * A failed sync answers 500 so Stripe retries; an event that isn't ours to handle is acknowledged and ignored.
 */
export async function handleWebhook(
	raw: string,
	signature: string | null,
	deps: { stripe: StripeLike; db: Kysely<Database>; secret: string }
): Promise<Response> {
	if (!signature) return reply(400);
	let event;
	try {
		event = await deps.stripe.webhooks.constructEventAsync(raw, signature, deps.secret);
	} catch {
		return reply(400);
	}
	if (!HANDLED.has(event.type)) return reply(200);
	const customer = (event.data.object as { customer?: string | { id: string } | null }).customer;
	const customerId = typeof customer === 'string' ? customer : customer?.id;
	if (!customerId) return reply(200);
	try {
		await syncCustomer(deps.stripe, deps.db, customerId);
	} catch (e) {
		// The kind of failure only: no ids, no body.
		console.error('stripe webhook sync', (e as { code?: string }).code ?? (e as Error).name);
		return reply(500);
	}
	return reply(200);
}
