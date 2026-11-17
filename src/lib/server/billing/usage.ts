import { sql, type Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';

/** Readings a day: a free account's short readings, and the plan's full ones. A day is the UTC day. */
export const FREE_DAILY = 3;
export const PLAN_DAILY = 30;

const DAY_MS = 86_400_000;
/** The UTC day as YYYY-MM-DD, passed in as text and cast in SQL, so no driver turns a date into a local time. */
const dayOf = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Counts one reading for the user today, if the day's limit allows it: one atomic statement, so two readings started
 * at once with one left let exactly one through. Rows older than yesterday (of every user) are dropped on the way.
 */
export async function takeReading(db: Kysely<Database>, userId: string, limit: number, now: Date = new Date()): Promise<boolean> {
	const today = dayOf(now);
	const yesterday = dayOf(new Date(now.getTime() - DAY_MS));
	await sql`delete from reading_usage where day < ${yesterday}::date`.execute(db);
	const res = await sql`
		insert into reading_usage (user_id, day, count) values (${userId}, ${today}::date, 1)
		on conflict (user_id, day) do update set count = reading_usage.count + 1 where reading_usage.count < ${limit}
		returning count`.execute(db);
	return res.rows.length > 0;
}

/** Gives a counted reading back (the model failed before its first words); never below 0. */
export async function giveBack(db: Kysely<Database>, userId: string, now: Date = new Date()): Promise<void> {
	await sql`update reading_usage set count = count - 1 where user_id = ${userId} and day = ${dayOf(now)}::date and count > 0`.execute(db);
}
