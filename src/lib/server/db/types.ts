import type { Generated } from 'kysely';

/** A user's whole My people list, stored as one opaque (already encrypted) text blob, with its version. */
export interface PeopleTable {
	user_id: string;
	data: string;
	version: number;
	updated_at: Date;
}

/** The Stripe customer of a user and the state of their subscription as Stripe last reported it. */
export interface BillingTable {
	user_id: string;
	customer_id: string;
	subscription_id: string | null;
	status: Generated<string>;
	period_end: Date | null;
	cancel_at_period_end: Generated<boolean>;
	updated_at: Generated<Date>;
}

/** Readings started per user per UTC day. */
export interface ReadingUsageTable {
	user_id: string;
	/** A `date` column: the drivers hand it back as a Date, so the code never compares it as text (see billing/usage.ts). */
	day: Date;
	count: number;
}

/** Every table the site's own code reads or writes through Kysely. */
export interface Database {
	people: PeopleTable;
	billing: BillingTable;
	reading_usage: ReadingUsageTable;
	_migrations: { name: string; at: Date };
}
