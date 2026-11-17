// The browser's side of the monthly plan: the billing routes' answers as outcomes the page can act on.
import type { Locale } from '$lib/i18n/locales';

/** What the visitor's plan is: `until` an ISO date. */
export interface Plan {
	active: boolean;
	until: string | null;
	renews: boolean;
}

/** Where a plan offer was shown or tapped, for analytics. */
export type PlanWhere = 'reading' | 'account' | 'short_end';

export type CheckoutOutcome = { kind: 'url'; url: string } | { kind: 'has_plan' | 'unavailable' | 'failed' };
export type PortalOutcome = { kind: 'url'; url: string } | { kind: 'unavailable' | 'failed' };

/** The terms page: Russian and Ukrainian have their own, every other language links the English one. */
export function termsPath(locale: Locale): string {
	return locale === 'ru' || locale === 'uk' ? `/${locale}/terms/` : '/terms/';
}

function isPlan(v: unknown): v is Plan {
	const p = v as Plan | null;
	return !!p && typeof p.active === 'boolean' && typeof p.renews === 'boolean' && (p.until === null || typeof p.until === 'string');
}

async function json(r: { json: () => Promise<unknown> }): Promise<Record<string, unknown>> {
	try {
		const v = await r.json();
		return typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {};
	} catch {
		return {};
	}
}

async function post(url: string, body: unknown): Promise<{ status: number; body: Record<string, unknown> } | null> {
	try {
		const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
		return { status: r.status, body: await json(r) };
	} catch {
		return null;
	}
}

/** Reads the plan; null when it can't be read (signed out, offline, an odd answer). */
export async function readPlan(): Promise<Plan | null> {
	try {
		const r = await fetch('/api/billing/status');
		if (!r.ok) return null;
		const v = await r.json();
		return isPlan(v) ? v : null;
	} catch {
		return null;
	}
}

/** Asks the server to read the plan from Stripe (the return from Checkout or the portal), and gives it. */
export async function syncPlan(): Promise<Plan | null> {
	const r = await post('/api/billing/sync', {});
	return r && r.status === 200 && isPlan(r.body) ? r.body : null;
}

export async function postCheckout(returnTo: string, locale: Locale): Promise<CheckoutOutcome> {
	const r = await post('/api/billing/checkout', { returnTo, locale });
	if (!r) return { kind: 'failed' };
	if (r.status === 200 && typeof r.body.url === 'string') return { kind: 'url', url: r.body.url };
	if (r.status === 409 && r.body.error === 'has_plan') return { kind: 'has_plan' };
	if (r.status === 503) return { kind: 'unavailable' };
	return { kind: 'failed' };
}

export async function postPortal(returnTo: string, locale: Locale): Promise<PortalOutcome> {
	const r = await post('/api/billing/portal', { returnTo, locale });
	if (!r) return { kind: 'failed' };
	if (r.status === 200 && typeof r.body.url === 'string') return { kind: 'url', url: r.body.url };
	if (r.status === 503) return { kind: 'unavailable' };
	return { kind: 'failed' };
}

/** A plan's date in the visitor's language ("17 Dec 2026"); empty when the date isn't one. */
export function planDate(iso: string | null, locale: Locale): string {
	const d = iso ? new Date(iso) : null;
	if (!d || Number.isNaN(d.getTime())) return '';
	return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(d);
}
