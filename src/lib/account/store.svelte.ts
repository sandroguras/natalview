import { track } from '$lib/analytics';
import { markOwnChart } from '$lib/form/draft';
import { i18n } from '$lib/i18n/locale.svelte';
import { onScreen } from '$lib/share/current.svelte';
import { authClient } from './client';
import { isEmail, normalizeCode, normalizeEmail } from './input';
import { postCheckout, postPortal, readPlan, syncPlan, type Plan, type PlanWhere } from './plan';

export type SignInError = 'email' | 'code' | 'expired' | 'unavailable' | 'network' | 'too-many';
/** Where a sign-in started, for analytics: the header's Sign in, Save to My people, or the People sheet, or the plan offer. */
export type SignInVia = 'header' | 'save' | 'people' | 'plan' | 'read' | 'text';
/** Why the sheet opened, for its first line. */
export type SignInWhy = 'save' | 'again' | 'read' | 'text';

/** Where a Google sign-in parks the page's `#` part (birth data, never sent to a server) and a pending save. */
const RETURN_KEY = 'natal-signin-return';
/**
 * How far this browser's clock may be off the server's when a Google return is matched to its session: the session
 * is the server's, the time the visitor left for Google is this browser's.
 */
const CLOCK_SLACK_MS = 5 * 60 * 1000;

/** Blocked site data makes even touching `sessionStorage` throw. */
function session(): Storage | null {
	try {
		return typeof sessionStorage === 'undefined' ? null : sessionStorage;
	} catch {
		return null;
	}
}

/**
 * The `#` part that brings the chart on screen back after a trip away from the page (Google, Stripe). A linked or
 * pair chart has one in the address already. The visitor's own chart has none, so its short link goes along instead,
 * marked as theirs, the way a language switch carries it: the page then opens it as their own chart, not a shared one.
 */
function chartHash(store: Storage | null): string {
	if (location.hash) return location.hash;
	if (!store || onScreen.mode !== 'chart' || !onScreen.fragment) return '';
	markOwnChart(onScreen.fragment, store);
	return `#${onScreen.fragment}`;
}

/** What waits for a sign-in: a save to My people, or Checkout for the plan (with where the offer was). */
export type AfterSignIn = { kind: 'save' } | { kind: 'checkout'; where: PlanWhere };

interface AuthError {
	status?: number;
	code?: string;
}

/** The kind of sign-in failure a response (or a thrown fetch error) stands for. */
function failure(e: AuthError | null | undefined, fallback: SignInError): SignInError {
	if (!e || !e.status) return 'network';
	if (e.code === 'INVALID_OTP') return 'code';
	if (e.code === 'OTP_EXPIRED') return 'expired';
	if (e.code === 'TOO_MANY_ATTEMPTS' || e.status === 429) return 'too-many';
	if (e.status === 503) return 'unavailable';
	if (e.code === 'INVALID_EMAIL') return 'email';
	return e.status >= 500 ? 'unavailable' : fallback;
}

/**
 * The visitor's account in this browser: whether they are signed in, and the sign-in sheet. Having an account is
 * optional; everything works signed out.
 */
class AccountStore {
	status = $state<'unknown' | 'out' | 'in'>('unknown');
	email = $state<string | null>(null);
	sheet = $state<{ open: boolean; step: 'email' | 'code'; email: string; error: SignInError | null }>({ open: false, step: 'email', email: '', error: null });
	/** Whether "Continue with Google" is set up on the server. */
	googleAvailable = $state(false);
	/** A Google sign-in came back with a save waiting: the save form opens for the chart on screen. */
	resumeSave = $state(false);
	/** Why the sheet opened, for its first line: a save waiting, or a delete that needs a fresh sign-in. */
	why = $state<SignInWhy | null>(null);

	/** The monthly plan: null while unknown and signed out. */
	plan = $state<Plan | null>(null);
	/** Said once on the page: the plan is on (the return from Checkout with an active plan). */
	notice = $state<'plan_on' | null>(null);
	/** The plan's last read (or the sync on a return from Stripe), for tests. */
	planRead: Promise<void> = Promise.resolve();
	/** Goes up on every sign-in and sign-out: a plan read that started in an earlier one is ignored. */
	private planEpoch = 0;

	/** The question which sign-in buttons the server has (Google), asked alongside the session: nothing waits for it. */
	optionsRead: Promise<void> = Promise.resolve();
	private loading: Promise<void> | null = null;
	private pendingAfterSignIn: (() => void) | null = null;
	/** The kind of what waits (see AfterSignIn): a Google sign-in parks it, as the callback can't survive the trip. */
	private pendingKind: AfterSignIn | null = null;
	private listeners = new Set<(status: 'in' | 'out') => void | Promise<void>>();

	/** Calls `fn` whenever this browser signs in or out (not for the first read of the session). */
	onChange(fn: (status: 'in' | 'out') => void | Promise<void>) {
		this.listeners.add(fn);
	}
	private async set(status: 'in' | 'out', email: string | null) {
		// Signing in again as someone else (the fresh sign-in before a delete) is a change too: their own list loads.
		const changed = this.status !== status || (status === 'in' && this.email?.toLowerCase() !== email?.toLowerCase());
		this.status = status;
		this.email = email;
		// A save waiting from a Google return belongs to the sign-in it came with, not to a later one.
		if (changed) this.resumeSave = false;
		if (changed) this.planChanged(status);
		if (changed) await Promise.all([...this.listeners].map((fn) => fn(status)));
	}

	/** Reads the session once per page, and finishes a Google return. */
	load(): Promise<void> {
		return (this.loading ??= this.read());
	}
	private async read() {
		// Before the first wait: the page reads its `#` part (the chart) right after starting this load.
		const back = this.takeGoogleReturn();
		const billing = this.takeBillingReturn();
		// Not waited for: "Continue with Google" appears when the answer comes; the signed-in state doesn't wait on it.
		this.optionsRead = fetch('/api/account/options')
			.then(async (r) => (r.ok ? ((await r.json()) as { google?: boolean } | null) : null))
			.then(
				(o) => void (this.googleAvailable = o?.google === true),
				() => {}
			);
		const s = await authClient.getSession().then(
			(r) => (r.error ? null : r.data),
			() => null
		);
		// The first read sets the state without telling the listeners: the list store loads right after.
		this.status = s?.user ? 'in' : 'out';
		this.email = s?.user?.email ?? null;
		let wantCheckout: PlanWhere | null = null;
		if (back.google && this.status === 'in') {
			// Only a return from Google counts, not every page load with a session, and only with a session made after
			// leaving for Google: an older one (signed in already, or by email after backing out of Google) is not it.
			const made = new Date(s?.session?.createdAt ?? 0).getTime();
			const fresh = back.at !== null && made >= back.at - CLOCK_SLACK_MS;
			if (fresh) track('sign_in_done', { method: 'google' });
			if (back.after?.kind === 'save') this.resumeSave = true;
			// Checkout goes on by itself, only after a sign-in made for it (not a stale note).
			else if (back.after?.kind === 'checkout' && fresh) wantCheckout = back.after.where;
		}
		if (this.status === 'in') this.planRead = this.readPlanNow(billing);
		if (wantCheckout) void this.checkout(wantCheckout);
	}

	/** Reads the plan (after a return from Stripe, from Stripe itself); a read from an earlier sign-in is dropped. */
	private async readPlanNow(back: 'done' | 'back' | null): Promise<void> {
		const epoch = ++this.planEpoch;
		const plan = await (back ? syncPlan() : readPlan());
		if (epoch !== this.planEpoch) return;
		if (plan) this.plan = plan;
		if (back === 'done' && plan?.active) {
			this.notice = 'plan_on';
			track('checkout_done');
		}
	}
	private planChanged(status: 'in' | 'out') {
		this.planEpoch++;
		this.notice = null;
		if (status === 'out') {
			this.plan = null;
			return;
		}
		this.plan = null;
		this.planRead = this.readPlanNow(null);
	}

	/**
	 * Back from Stripe: `?checkout=done` or `?portal=back` (the plan is read from Stripe by the caller), and
	 * `?checkout=cancel` (nothing to do). The parameter goes from the address, the `#` part stays.
	 */
	private takeBillingReturn(): 'done' | 'back' | null {
		let query: URLSearchParams;
		try {
			query = new URLSearchParams(location.search ?? '');
		} catch {
			return null;
		}
		const checkout = query.get('checkout');
		const portal = query.get('portal');
		if (checkout === null && portal === null) return null;
		query.delete('checkout');
		query.delete('portal');
		const rest = query.toString();
		try {
			history.replaceState(history.state, '', location.pathname + (rest ? `?${rest}` : '') + (location.hash ?? ''));
		} catch {
			/* no history: the parameter stays, and a reload syncs again, which is harmless */
		}
		if (checkout === 'done') return 'done';
		return portal === 'back' ? 'back' : null;
	}

	/**
	 * Leaves for Stripe Checkout; the page comes back to this address with the chart on screen (see chartHash).
	 * `has_plan`: the plan is read again and the visitor stays.
	 */
	async checkout(where: PlanWhere): Promise<'redirected' | 'has_plan' | 'unavailable' | 'failed'> {
		track('checkout_start', { where });
		const r = await postCheckout(this.returnTo(), i18n.locale);
		if (r.kind === 'url') {
			location.assign(r.url);
			return 'redirected';
		}
		if (r.kind === 'has_plan') await (this.planRead = this.readPlanNow(null));
		return r.kind;
	}

	/** Leaves for Stripe's customer portal (manage or cancel the plan). */
	async portal(): Promise<'redirected' | 'unavailable' | 'failed'> {
		track('portal_open');
		const r = await postPortal(this.returnTo(), i18n.locale);
		if (r.kind === 'url') {
			location.assign(r.url);
			return 'redirected';
		}
		return r.kind === 'unavailable' ? 'unavailable' : 'failed';
	}

	/** This page's address, with the chart on screen in its `#` part, for Stripe to come back to. */
	private returnTo(): string {
		let hash = location.hash;
		try {
			hash = chartHash(session());
		} catch {
			/* blocked: the return then lands on the page without the chart */
		}
		return location.pathname + (location.search ?? '') + hash;
	}
	/**
	 * Back from Google: says whether this page load is the return from Google (and when the visitor left for it), puts
	 * the page's `#` part back and says whether a save was waiting. A save only with a `#` part: with none (the
	 * visitor's own chart isn't in the address) no chart comes back, and the form would open on a later one.
	 * A sign-in that failed or was cancelled at Google comes back with `?error=` (see google()): the chart comes back,
	 * the error goes from the address, and nothing else happens (the sheet stays closed, no save opens).
	 */
	private takeGoogleReturn(): { google: boolean; after: AfterSignIn | null; at: number | null } {
		const none = { google: false, after: null, at: null };
		const store = session();
		if (!store) return none;
		let raw: string | null;
		try {
			raw = store.getItem(RETURN_KEY);
			if (!raw) return none;
			store.removeItem(RETURN_KEY);
		} catch {
			/* blocked: carry on without it */
			return none;
		}
		try {
			const parked = JSON.parse(raw) as { hash?: string; save?: boolean; after?: string; where?: string; at?: number };
			const at = typeof parked.at === 'number' && Number.isFinite(parked.at) ? parked.at : null;
			const hash = typeof parked.hash === 'string' && parked.hash.length >= 2 && parked.hash.startsWith('#') ? parked.hash : '';
			const query = new URLSearchParams(location.search ?? '');
			const failed = query.has('error');
			query.delete('error');
			query.delete('error_description');
			if (hash || failed) {
				const rest = query.toString();
				history.replaceState(history.state, '', location.pathname + (rest ? `?${rest}` : '') + (hash || location.hash || ''));
			}
			if (failed) return none;
			// `save: true` is the shape an earlier version parked: a save. A save needs a `#` part (see above); a checkout
			// doesn't (it goes on without the chart if none came back).
			let after: AfterSignIn | null = null;
			if (parked.after === 'checkout' && (parked.where === 'reading' || parked.where === 'account' || parked.where === 'short_end')) after = { kind: 'checkout', where: parked.where };
			else if ((parked.after === 'save' || parked.save === true) && hash !== '') after = { kind: 'save' };
			return { google: true, after, at };
		} catch {
			/* damaged: back from Google all the same, without the chart */
			return { google: true, after: null, at: null };
		}
	}

	/**
	 * Opens the sheet; `then` runs once after a code sign-in (a waiting save, the only step that waits). `via` says
	 * where it was opened from, for analytics.
	 */
	openSignIn(via: SignInVia, then?: () => void, why: SignInWhy | null = then ? 'save' : null, after: AfterSignIn | null = then ? { kind: 'save' } : null) {
		track('sign_in_start', { via });
		this.pendingAfterSignIn = then ?? null;
		this.pendingKind = then ? after : null;
		this.why = why;
		this.sheet = { open: true, step: 'email', email: '', error: null };
	}
	closeSignIn() {
		this.pendingAfterSignIn = null;
		this.pendingKind = null;
		this.sheet = { ...this.sheet, open: false, error: null };
	}

	/** Mails a sign-in code; `resend` is "Send a new code" (for analytics only). */
	async sendCode(raw: string, resend = false): Promise<boolean> {
		const email = normalizeEmail(raw);
		this.sheet = { ...this.sheet, email, error: null };
		if (!isEmail(email)) {
			this.sheet.error = 'email';
			return false;
		}
		try {
			const r = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });
			if (r.error) {
				this.sheet.error = failure(r.error, 'unavailable');
				return false;
			}
		} catch {
			this.sheet.error = 'network';
			return false;
		}
		track('sign_in_code_sent', { resend: resend ? '1' : '0' });
		this.sheet.step = 'code';
		return true;
	}

	async verify(rawCode: string): Promise<boolean> {
		this.sheet.error = null;
		try {
			const r = await authClient.signIn.emailOtp({ email: this.sheet.email, otp: normalizeCode(rawCode) });
			if (r.error) {
				this.sheet.error = failure(r.error, 'code');
				return false;
			}
		} catch {
			this.sheet.error = 'network';
			return false;
		}
		const then = this.pendingAfterSignIn;
		const email = this.sheet.email;
		this.pendingAfterSignIn = null;
		this.pendingKind = null;
		this.sheet = { open: false, step: 'email', email: '', error: null };
		// Signed in by email: a Google return parked earlier (left for Google, then came back without it) is over.
		try {
			session()?.removeItem(RETURN_KEY);
		} catch {
			/* blocked: nothing was parked */
		}
		track('sign_in_done', { method: 'email' });
		await this.set('in', email);
		then?.();
		return true;
	}

	/** Leaves for Google and comes back to this same page; the `#` part stays in this browser. */
	async google(): Promise<void> {
		this.sheet.error = null;
		const store = session();
		const after = this.pendingKind;
		let hash = location.hash;
		try {
			// Something waiting (a save, or Checkout): the visitor's own chart comes back with them, and it goes on.
			if (after) hash = chartHash(store);
			store?.setItem(RETURN_KEY, JSON.stringify({ hash, after: after?.kind ?? null, where: after?.kind === 'checkout' ? after.where : undefined, at: Date.now() }));
		} catch {
			/* blocked: the return then lands on the page without the chart */
		}
		try {
			// Back to this page either way: a cancelled or failed sign-in too (never with the `#` part, which stays here).
			const back = location.origin + location.pathname;
			const r = await authClient.signIn.social({ provider: 'google', callbackURL: back, errorCallbackURL: back });
			if (r.error) throw r.error;
		} catch (e) {
			try {
				store?.removeItem(RETURN_KEY);
			} catch {
				/* nothing to undo */
			}
			this.sheet.error = failure(e as AuthError, 'unavailable');
		}
	}

	/**
	 * Signs out on the server, then here. If the server didn't confirm it (an error answer, or no connection), the
	 * session cookie may still be good, so this browser stays signed in and the answer is false: on a shared device
	 * "signed out" must be true.
	 */
	async signOut(): Promise<boolean> {
		try {
			const r = await authClient.signOut();
			if (r?.error) return false;
		} catch {
			return false;
		}
		track('sign_out');
		await this.set('out', null);
		return true;
	}

	/**
	 * The server no longer knows this browser's session (/api/people answered 401): signed out here, as after Sign
	 * out, without asking the server. Nothing opens; the header then offers Sign in.
	 */
	async sessionEnded(): Promise<void> {
		if (this.status === 'in') await this.set('out', null);
	}

	async deleteAccount(): Promise<'done' | 'sign-in-again' | 'failed'> {
		try {
			const r = await authClient.deleteUser();
			if (r.error) return r.error.code === 'SESSION_EXPIRED' ? 'sign-in-again' : 'failed';
		} catch {
			return 'failed';
		}
		track('account_delete');
		await this.set('out', null);
		return 'done';
	}
}

export const account = new AccountStore();
