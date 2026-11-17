import type { StripeLike, SubscriptionLike } from './stripe';

const DAY = 86400;

/**
 * A Stripe stand-in for local development: customers and subscriptions live in memory, Checkout "pays" at once and
 * hands back its success address. It has no webhooks, so the site syncs from the return address instead.
 */
export function createDevStripe(): StripeLike {
	let n = 0;
	// Ids of their own per instance (per dev server run): the database outlives a restart, and customer ids are unique.
	const run = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
	const subs: (SubscriptionLike & { customer: string })[] = [];
	const live = (customer: string) => subs.find((s) => s.customer === customer && s.status === 'active');
	const end = (s: SubscriptionLike) => {
		s.status = 'canceled';
	};

	return {
		customers: {
			async create() {
				return { id: `cus_dev_${run}_${++n}` };
			},
			async del(id) {
				for (const s of subs) if (s.customer === id) end(s);
				return {};
			}
		},
		checkout: {
			sessions: {
				async create(params) {
					const customer = params.customer;
					if (!customer) throw new Error('devStripe: checkout needs a customer');
					const now = Math.floor(Date.now() / 1000);
					subs.push({
						id: `sub_dev_${run}_${++n}`,
						customer,
						status: 'active',
						created: now,
						cancel_at_period_end: false,
						cancel_at: null,
						items: { data: [{ current_period_end: now + 30 * DAY }] }
					});
					return { id: `cs_dev_${run}_${++n}`, url: params.success_url ?? null };
				}
			}
		},
		billingPortal: {
			sessions: {
				async create(params) {
					const sub = params.customer ? live(params.customer) : undefined;
					if (sub) sub.cancel_at_period_end = true;
					return { url: params.return_url ?? '' };
				}
			}
		},
		subscriptions: {
			async list(params) {
				const data = subs.filter((s) => s.customer === params.customer).sort((a, b) => b.created - a.created);
				return { data: data.slice(0, params.limit) };
			},
			async cancel(id) {
				const sub = subs.find((s) => s.id === id);
				if (sub) end(sub);
				return {};
			}
		},
		webhooks: {
			async constructEventAsync() {
				throw new Error('devStripe has no webhooks');
			}
		}
	};
}

/** The one shared instance, so Checkout, the portal and the sync all see the same subscriptions until the server restarts. */
export const devStripe = createDevStripe();
