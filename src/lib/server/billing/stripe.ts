import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import Stripe from 'stripe';
import { BillingNotConfiguredError } from '../notConfigured';
import { devStripe } from './devStripe';

export { BillingNotConfiguredError };

/** The part of a Stripe subscription the site reads. The period end is on its items, in seconds. */
export interface SubscriptionLike {
	id: string;
	status: string;
	created: number;
	cancel_at_period_end: boolean;
	cancel_at: number | null;
	items: { data: { current_period_end: number }[] };
}

/**
 * The part of the Stripe SDK the site calls, so tests and the local fake can stand in. The real SDK object satisfies it.
 * Params use the SDK's own types, results only the fields read.
 */
export interface StripeLike {
	customers: {
		create(params: Stripe.CustomerCreateParams): Promise<{ id: string }>;
		del(id: string): Promise<unknown>;
	};
	checkout: {
		sessions: {
			create(params: Stripe.Checkout.SessionCreateParams): Promise<{ id: string; url: string | null }>;
		};
	};
	billingPortal: {
		sessions: {
			create(params: Stripe.BillingPortal.SessionCreateParams): Promise<{ url: string }>;
		};
	};
	subscriptions: {
		list(params: { customer: string; status: 'all'; limit: number }): Promise<{ data: SubscriptionLike[] }>;
		cancel(id: string): Promise<unknown>;
	};
	webhooks: {
		constructEventAsync(payload: string, header: string, secret: string): Promise<Stripe.Event>;
	};
}

let memo: StripeLike | undefined;

/** The Stripe client: the real SDK, or in local development without a key the in-memory fake. */
export function getStripe(): StripeLike {
	if (memo) return memo;
	if (env.STRIPE_SECRET_KEY) {
		memo = new Stripe(env.STRIPE_SECRET_KEY);
	} else if (dev) {
		memo = devStripe;
	} else {
		throw new BillingNotConfiguredError('STRIPE_SECRET_KEY is not set');
	}
	return memo;
}

/** The plan's settings for Checkout. In local development without a key the price is a stand-in. */
export function billingSettings(): { priceId: string; managed: boolean } {
	const priceId = env.STRIPE_PRICE_ID || (dev && !env.STRIPE_SECRET_KEY ? 'price_dev' : '');
	if (!priceId) throw new BillingNotConfiguredError('STRIPE_PRICE_ID is not set');
	return { priceId, managed: env.STRIPE_MANAGED_PAYMENTS !== '0' };
}

/**
 * The webhook's signing secret, or null. Read on its own: the webhook needs no price id, and a missing one (which only
 * stops new Checkouts) must not stop renewals and cancels from reaching the site.
 */
export function webhookSecret(): string | null {
	return env.STRIPE_WEBHOOK_SECRET || null;
}
