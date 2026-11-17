import type { Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';
import { customerMissing } from './errors';
import { ENTITLED } from './plan';
import type { StripeLike, SubscriptionLike } from './stripe';

/**
 * When a subscription's paid time ends, in seconds (none: 0): the latest period end among its items, or its cancel_at
 * when that comes earlier (a cancel set for a date inside the period).
 */
const periodEnd = (s: SubscriptionLike) => {
	const items = Math.max(0, ...s.items.data.map((i) => i.current_period_end));
	return s.cancel_at != null && s.cancel_at > 0 && s.cancel_at < items ? s.cancel_at : items;
};

/**
 * Re-reads a customer's subscriptions from Stripe and stores the one that counts: an entitled one (the later period end
 * if there are two), else the newest. Stripe is the source of truth, so every webhook and the return from Checkout
 * come here instead of trusting an event's own contents. A customer with no billing row is not ours: nothing written.
 */
export async function syncCustomer(stripe: StripeLike, db: Kysely<Database>, customerId: string): Promise<void> {
	const row = await db.selectFrom('billing').select('user_id').where('customer_id', '=', customerId).executeTakeFirst();
	if (!row) return;
	let data: SubscriptionLike[];
	try {
		({ data } = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 10 }));
	} catch (e) {
		// The customer was deleted at Stripe: nothing is live. Anything else is for the caller (the webhook retries).
		if (!customerMissing(e)) throw e;
		data = [];
	}
	const entitled = data.filter((s) => ENTITLED.includes(s.status)).sort((a, b) => periodEnd(b) - periodEnd(a));
	const chosen = entitled[0] ?? [...data].sort((a, b) => b.created - a.created)[0];
	const values = chosen
		? {
				subscription_id: chosen.id,
				status: chosen.status,
				period_end: periodEnd(chosen) > 0 ? new Date(periodEnd(chosen) * 1000) : null,
				cancel_at_period_end: chosen.cancel_at_period_end || chosen.cancel_at != null
			}
		: { subscription_id: null, status: 'none', period_end: null, cancel_at_period_end: false };
	await db.updateTable('billing').set({ ...values, updated_at: new Date() }).where('customer_id', '=', customerId).execute();
}
