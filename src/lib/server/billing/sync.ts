import type { Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';
import { ENTITLED } from './plan';
import type { StripeLike, SubscriptionLike } from './stripe';

/** The latest period end among a subscription's items, in seconds (none: 0). */
const periodEnd = (s: SubscriptionLike) => Math.max(0, ...s.items.data.map((i) => i.current_period_end));

/**
 * Re-reads a customer's subscriptions from Stripe and stores the one that counts: an entitled one (the later period end
 * if there are two), else the newest. Stripe is the source of truth, so every webhook and the return from Checkout
 * come here instead of trusting an event's own contents. A customer with no billing row is not ours: nothing written.
 */
export async function syncCustomer(stripe: StripeLike, db: Kysely<Database>, customerId: string): Promise<void> {
	const row = await db.selectFrom('billing').select('user_id').where('customer_id', '=', customerId).executeTakeFirst();
	if (!row) return;
	const { data } = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 10 });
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
