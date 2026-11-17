import type { Kysely } from 'kysely';
import type Stripe from 'stripe';
import { LOCALES, type Locale } from '$lib/i18n/locales';
import { isTrustedOrigin } from '$lib/server/auth/origins';
import type { Database } from '$lib/server/db/types';
import { isNotConfigured } from '$lib/server/notConfigured';
import { customerMissing } from './errors';
import { ENTITLED, planOf } from './plan';
import { returnUrl } from './returnUrl';
import type { StripeLike, SubscriptionLike } from './stripe';
import { syncCustomer } from './sync';

export type BillingAction = 'checkout' | 'portal' | 'sync' | 'status';

export type BillingResponse = { status: number; body: unknown };

/** What the visitor's plan is, for the page: `until` an ISO date. */
export interface PlanAnswer {
	active: boolean;
	until: string | null;
	renews: boolean;
}

export interface BillingDeps {
	db: Kysely<Database>;
	/** Getters, so an answer that needs no Stripe (the status) works without it being set up. They throw "not configured". */
	stripe: () => StripeLike;
	settings: () => { priceId: string; managed: boolean };
	/** The site's trusted origins (the list Better Auth gets, read by isTrustedOrigin). */
	origins: readonly string[];
}

export interface BillingInput {
	user: { id: string; email: string | null } | null | undefined;
	/** The origin of the request's own URL. */
	origin: string;
	/** The parsed JSON body (undefined when there is none or it isn't JSON). */
	body: unknown;
}

/** Stripe's Checkout and portal language values for the site's languages; Stripe has none for Ukrainian. */
const STRIPE_LOCALE: Record<Locale, Stripe.Checkout.SessionCreateParams.Locale & Stripe.BillingPortal.SessionCreateParams.Locale> = {
	en: 'en', ru: 'ru', uk: 'auto', pl: 'pl', ro: 'ro', it: 'it', es: 'es', pt: 'pt', fr: 'fr', de: 'de', tr: 'tr', zh: 'zh', ja: 'ja'
};

const reply = (status: number, body: unknown): BillingResponse => ({ status, body });
const BAD = reply(400, { error: 'bad_request' });

/** A sync asked for within this long of the last read from Stripe answers that read: Stripe isn't called again. */
const SYNC_EVERY_MS = 10_000;
/** The status reads Stripe again for a plan past its stored end at most this often (see status). */
const STATUS_RESYNC_MS = 60_000;

/** The plan as the page reads it. */
async function planAnswer(db: Kysely<Database>, userId: string): Promise<PlanAnswer> {
	const plan = await planOf(db, userId);
	return plan.active ? { active: true, until: plan.until.toISOString(), renews: plan.renews } : { active: false, until: null, renews: false };
}

/** A new Stripe customer for the user, tied by user id. */
async function newCustomer(stripe: StripeLike, user: { id: string; email: string | null }): Promise<string> {
	const params: Stripe.CustomerCreateParams = { metadata: { user_id: user.id } };
	if (user.email) params.email = user.email;
	return (await stripe.customers.create(params)).id;
}

/** The user's stored customer, made first if there is none. Two first purchases at once end up with one customer. */
async function customerOf(stripe: StripeLike, db: Kysely<Database>, user: { id: string; email: string | null }): Promise<string> {
	const stored = await db.selectFrom('billing').select('customer_id').where('user_id', '=', user.id).executeTakeFirst();
	if (stored) return stored.customer_id;
	const created = await newCustomer(stripe, user);
	await db.insertInto('billing').values({ user_id: user.id, customer_id: created, status: 'none' }).onConflict((oc) => oc.column('user_id').doNothing()).execute();
	const winner = await db.selectFrom('billing').select('customer_id').where('user_id', '=', user.id).executeTakeFirstOrThrow();
	if (winner.customer_id !== created) await stripe.customers.del(created).catch(() => {});
	return winner.customer_id;
}

/** Replaces a deleted customer: the new one, with the old plan forgotten (it went with the old customer). */
async function replaceCustomer(stripe: StripeLike, db: Kysely<Database>, user: { id: string; email: string | null }): Promise<string> {
	const created = await newCustomer(stripe, user);
	await db
		.updateTable('billing')
		.set({ customer_id: created, subscription_id: null, status: 'none', period_end: null, cancel_at_period_end: false, updated_at: new Date() })
		.where('user_id', '=', user.id)
		.execute();
	return created;
}

/** The request body's returnTo and locale, or null when either is not acceptable. */
function target(body: unknown): { returnTo: unknown; locale: Locale } | null {
	const { returnTo, locale } = (typeof body === 'object' && body !== null ? body : {}) as { returnTo?: unknown; locale?: unknown };
	return typeof locale === 'string' && (LOCALES as readonly string[]).includes(locale) ? { returnTo, locale: locale as Locale } : null;
}

/**
 * Checkout or the portal is open: Stripe may change the plan any moment now, so the next sync reads it however recent
 * the last read was (the return from Checkout can come within seconds).
 */
async function expectChange(db: Kysely<Database>, userId: string): Promise<void> {
	await db.updateTable('billing').set({ updated_at: new Date(0) }).where('user_id', '=', userId).execute();
}

async function checkout(input: BillingInput & { user: { id: string; email: string | null } }, deps: BillingDeps): Promise<BillingResponse> {
	const { user, origin } = input;
	const to = target(input.body);
	const success = to && returnUrl(origin, to.returnTo, { checkout: 'done' });
	const cancel = to && returnUrl(origin, to.returnTo, { checkout: 'cancel' });
	if (!to || !success || !cancel) return BAD;

	const stripe = deps.stripe();
	// Stripe first, not the stored row: a webhook that never came must not let a subscriber pay twice.
	const stored = await deps.db.selectFrom('billing').select('customer_id').where('user_id', '=', user.id).executeTakeFirst();
	if (stored) await syncCustomer(stripe, deps.db, stored.customer_id);
	if ((await planOf(deps.db, user.id)).active) return reply(409, { error: 'has_plan' });

	const { priceId, managed } = deps.settings();
	const params = (customer: string): Stripe.Checkout.SessionCreateParams => ({
		mode: 'subscription',
		customer,
		line_items: [{ price: priceId, quantity: 1 }],
		...(managed ? { managed_payments: { enabled: true } } : { automatic_tax: { enabled: true }, customer_update: { address: 'auto' } }),
		client_reference_id: user.id,
		metadata: { user_id: user.id },
		subscription_data: { metadata: { user_id: user.id } },
		success_url: success,
		cancel_url: cancel,
		locale: STRIPE_LOCALE[to.locale]
	});

	const customer = await customerOf(stripe, deps.db, user);
	let session;
	try {
		session = await stripe.checkout.sessions.create(params(customer));
	} catch (e) {
		if (!customerMissing(e)) throw e;
		session = await stripe.checkout.sessions.create(params(await replaceCustomer(stripe, deps.db, user)));
	}
	if (!session.url) return reply(503, { error: 'unavailable' });
	await expectChange(deps.db, user.id);
	return reply(200, { url: session.url });
}

async function portal(input: BillingInput & { user: { id: string; email: string | null } }, deps: BillingDeps): Promise<BillingResponse> {
	const to = target(input.body);
	const back = to && returnUrl(input.origin, to.returnTo, { portal: 'back' });
	if (!to || !back) return BAD;
	const stored = await deps.db.selectFrom('billing').select('customer_id').where('user_id', '=', input.user.id).executeTakeFirst();
	if (!stored) return reply(404, { error: 'no_customer' });
	try {
		const session = await deps.stripe().billingPortal.sessions.create({ customer: stored.customer_id, return_url: back, locale: STRIPE_LOCALE[to.locale] });
		await expectChange(deps.db, input.user.id);
		return reply(200, { url: session.url });
	} catch (e) {
		// The customer was deleted at Stripe: there is nothing to manage.
		if (customerMissing(e)) return reply(404, { error: 'no_customer' });
		throw e;
	}
}

/**
 * The billing routes without SvelteKit. The request's origin must be one of the site's own, because the addresses
 * Stripe sends the visitor back to are built from it.
 */
export async function handleBilling(action: BillingAction, input: BillingInput, deps: BillingDeps): Promise<BillingResponse> {
	const { user } = input;
	if (!user) return reply(401, { error: 'sign_in' });
	if ((action === 'checkout' || action === 'portal') && !isTrustedOrigin(deps.origins, input.origin)) return BAD;
	const signedIn = { ...input, user };
	if (action === 'checkout') return checkout(signedIn, deps);
	if (action === 'portal') return portal(signedIn, deps);
	const stored = await deps.db
		.selectFrom('billing')
		.select(['customer_id', 'status', 'period_end', 'updated_at'])
		.where('user_id', '=', user.id)
		.executeTakeFirst();
	const age = stored ? Date.now() - stored.updated_at.getTime() : 0;
	// The return from Stripe: read Stripe, unless an active plan was read a moment ago (a webhook, or a sync asked for
	// twice). An inactive row is always read again: a webhook that came just before the return may have stored `incomplete`.
	if (action === 'sync' && stored && (!ENTITLED.includes(stored.status) || age >= SYNC_EVERY_MS)) await syncCustomer(deps.stripe(), deps.db, stored.customer_id);
	// The page's status: a plan past its stored end may have renewed without its webhook reaching the site. Stripe is
	// read first; if it can't be, the stored row answers (the plan stays on through its renewal grace, see planOf).
	if (action === 'status' && stored && ENTITLED.includes(stored.status) && stored.period_end && stored.period_end.getTime() < Date.now() && age > STATUS_RESYNC_MS) {
		try {
			await syncCustomer(deps.stripe(), deps.db, stored.customer_id);
		} catch (e) {
			// The kind of failure only: no ids, no message.
			if (!isNotConfigured(e)) console.error('billing status sync', (e as { code?: string }).code ?? (e as Error)?.name);
			// The attempt is recorded, so an outage costs one try a minute, not one on every status call.
			await deps.db.updateTable('billing').set({ updated_at: new Date() }).where('user_id', '=', user.id).execute();
		}
	}
	return reply(200, await planAnswer(deps.db, user.id));
}

/**
 * Ends a user's billing before their account goes: cancels every subscription of their customer that is still
 * running (a failed cancel throws, so the deletion stops), then deletes the customer, which only logs on failure.
 * No row, nothing to do. `stripe` may be a getter, so a user who never paid needs Stripe set up for nothing.
 */
export async function cancelBilling(stripe: StripeLike | (() => StripeLike), db: Kysely<Database>, userId: string): Promise<void> {
	const stored = await db.selectFrom('billing').select('customer_id').where('user_id', '=', userId).executeTakeFirst();
	if (!stored) return;
	const client = typeof stripe === 'function' ? stripe() : stripe;
	let data: SubscriptionLike[];
	try {
		({ data } = await client.subscriptions.list({ customer: stored.customer_id, status: 'all', limit: 100 }));
	} catch (e) {
		// The customer is already gone at Stripe: nothing is running, the account may go.
		if (customerMissing(e)) return;
		throw e;
	}
	for (const sub of data) {
		if (sub.status !== 'canceled' && sub.status !== 'incomplete_expired') await client.subscriptions.cancel(sub.id);
	}
	try {
		await client.customers.del(stored.customer_id);
	} catch (e) {
		// The kind of failure only: no ids, no message.
		console.error('stripe customer delete', (e as { code?: string }).code ?? (e as Error).name);
	}
}
