import type { Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';

/** What a user's plan is right now. */
export type Plan = { active: false } | { active: true; until: Date; renews: boolean };

/** The subscription states that keep the plan on (past_due: Stripe is still retrying the payment). */
export const ENTITLED = ['active', 'trialing', 'past_due'];

/** Whether the user has the monthly plan: an entitled status and a period end still ahead. */
export async function planOf(db: Kysely<Database>, userId: string, now: Date = new Date()): Promise<Plan> {
	const row = await db
		.selectFrom('billing')
		.select(['status', 'period_end', 'cancel_at_period_end'])
		.where('user_id', '=', userId)
		.executeTakeFirst();
	if (!row || !row.period_end || !ENTITLED.includes(row.status) || row.period_end.getTime() <= now.getTime()) {
		return { active: false };
	}
	return { active: true, until: row.period_end, renews: !row.cancel_at_period_end };
}
