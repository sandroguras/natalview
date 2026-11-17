import { track } from '$lib/analytics';
import { markOwnChart } from '$lib/form/draft';
import { onScreen } from '$lib/share/current.svelte';
import { authClient } from './client';
import { isEmail, normalizeCode, normalizeEmail } from './input';

export type SignInError = 'email' | 'code' | 'expired' | 'unavailable' | 'network' | 'too-many';
/** Where a sign-in started, for analytics: the header's Sign in, Save to My people, or the People sheet. */
export type SignInVia = 'header' | 'save' | 'people';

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
	why = $state<'save' | 'again' | null>(null);

	/** The question which sign-in buttons the server has (Google), asked alongside the session: nothing waits for it. */
	optionsRead: Promise<void> = Promise.resolve();
	private loading: Promise<void> | null = null;
	private pendingAfterSignIn: (() => void) | null = null;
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
		if (changed) await Promise.all([...this.listeners].map((fn) => fn(status)));
	}

	/** Reads the session once per page, and finishes a Google return. */
	load(): Promise<void> {
		return (this.loading ??= this.read());
	}
	private async read() {
		// Before the first wait: the page reads its `#` part (the chart) right after starting this load.
		const back = this.takeGoogleReturn();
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
		if (back.google && this.status === 'in') {
			// Only a return from Google counts, not every page load with a session, and only with a session made after
			// leaving for Google: an older one (signed in already, or by email after backing out of Google) is not it.
			const made = new Date(s?.session?.createdAt ?? 0).getTime();
			if (back.at !== null && made >= back.at - CLOCK_SLACK_MS) track('sign_in_done', { method: 'google' });
			if (back.save) this.resumeSave = true;
		}
	}
	/**
	 * Back from Google: says whether this page load is the return from Google (and when the visitor left for it), puts
	 * the page's `#` part back and says whether a save was waiting. A save only with a `#` part: with none (the
	 * visitor's own chart isn't in the address) no chart comes back, and the form would open on a later one.
	 * A sign-in that failed or was cancelled at Google comes back with `?error=` (see google()): the chart comes back,
	 * the error goes from the address, and nothing else happens (the sheet stays closed, no save opens).
	 */
	private takeGoogleReturn(): { google: boolean; save: boolean; at: number | null } {
		const none = { google: false, save: false, at: null };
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
			const parked = JSON.parse(raw) as { hash?: string; save?: boolean; at?: number };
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
			return { google: true, save: hash !== '' && parked.save === true, at };
		} catch {
			/* damaged: back from Google all the same, without the chart */
			return { google: true, save: false, at: null };
		}
	}

	/**
	 * Opens the sheet; `then` runs once after a code sign-in (a waiting save, the only step that waits). `via` says
	 * where it was opened from, for analytics.
	 */
	openSignIn(via: SignInVia, then?: () => void, why: 'save' | 'again' | null = then ? 'save' : null) {
		track('sign_in_start', { via });
		this.pendingAfterSignIn = then ?? null;
		this.why = why;
		this.sheet = { open: true, step: 'email', email: '', error: null };
	}
	closeSignIn() {
		this.pendingAfterSignIn = null;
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
		const save = this.pendingAfterSignIn !== null;
		let hash = location.hash;
		try {
			// A save for the visitor's own chart: it has no `#` in the address (only linked and pair charts do), so its
			// short link goes along instead, marked as theirs, the way a language switch carries it. The page then opens
			// it as their own chart, not a shared one, and the save form follows.
			if (save && !hash && store && onScreen.mode === 'chart' && onScreen.fragment) {
				hash = `#${onScreen.fragment}`;
				markOwnChart(onScreen.fragment, store);
			}
			store?.setItem(RETURN_KEY, JSON.stringify({ hash, save, at: Date.now() }));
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
