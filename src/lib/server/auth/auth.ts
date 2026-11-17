import { dev } from '$app/environment';
import { getRequestEvent } from '$app/server';
import { env } from '$env/dynamic/private';
import { dataKey } from '$lib/server/crypto/sealed';
import { getDb } from '$lib/server/db/db';
import { betterAuth } from 'better-auth';
import { sql } from 'kysely';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { AuthNotConfiguredError } from '../notConfigured';
import { DEV_ORIGINS } from './origins';
import { requestLocale, sendCode } from './mail';
import { authOptions } from './options';

export { AuthNotConfiguredError };

/** Local development only, so sign-in works on a fresh copy. Never used outside `dev`. */
const DEV_SECRET = 'natalview-local-development-only-secret-0123456789';

const isProduction = () => env.VERCEL_ENV === 'production';

/**
 * The site's own address: BETTER_AUTH_URL; else in production the project's production domain; else this preview's
 * branch address, or its deployment address; else nothing, and Better Auth takes it from each request.
 */
function baseURL(): string | undefined {
	if (env.BETTER_AUTH_URL) return env.BETTER_AUTH_URL;
	if (isProduction() && env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
	const host = env.VERCEL_BRANCH_URL || env.VERCEL_URL;
	return host ? `https://${host}` : undefined;
}

/**
 * natalview.com always; a preview's own two addresses on a preview; in dev the local dev server on any localhost port
 * (DEV_ORIGINS, read by Better Auth and by billing's isTrustedOrigin). Nothing wider.
 */
export function trustedOrigins(): string[] {
	const origins = ['https://natalview.com'];
	if (!isProduction()) {
		for (const host of [env.VERCEL_URL, env.VERCEL_BRANCH_URL]) if (host) origins.push(`https://${host}`);
	}
	if (dev) origins.push(DEV_ORIGINS);
	return origins;
}

/**
 * Mails the code, and on failure marks the request (locals.mailFailed) before rethrowing: Better Auth catches the
 * error, logs it and answers success, so the hook reads the mark to answer 503 instead of "code sent".
 */
async function sendCodeForRequest(to: string, code: string): Promise<void> {
	try {
		await sendCode(to, code, requestLocale());
	} catch (error) {
		try {
			getRequestEvent().locals.mailFailed = true;
		} catch {
			/* outside a request (a direct auth.api call): nobody to answer */
		}
		throw error;
	}
}

async function create() {
	// Checked before anything else: Better Auth would quietly fall back to a built-in secret.
	const secret = env.BETTER_AUTH_SECRET || (dev ? DEV_SECRET : '');
	if (!secret) throw new AuthNotConfiguredError();
	// Signing in is only offered when saving can work: without the key every list read and write would fail.
	dataKey();
	const db = await getDb();
	const google =
		env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
			? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }
			: undefined;
	const options = authOptions({
		db,
		secret,
		baseURL: baseURL(),
		trustedOrigins: trustedOrigins(),
		google,
		sendCode: sendCodeForRequest,
		// Cancels the plan at Stripe first; a failure stops the deletion (see options.ts). Loaded here, when an account is
		// deleted, so Better Auth's start (every signed-in request) doesn't load billing and the Stripe SDK.
		beforeDeleteUser: async (user) => {
			const [{ cancelBilling }, { getStripe }] = await Promise.all([import('$lib/server/billing/handle'), import('$lib/server/billing/stripe')]);
			await cancelBilling(getStripe, db, user.id);
		}
	});
	// sveltekitCookies goes last: it copies cookies set by server-side calls onto the SvelteKit response.
	return betterAuth({ ...options, plugins: [...options.plugins, sveltekitCookies(getRequestEvent)] });
}

export type Auth = Awaited<ReturnType<typeof create>>;

let pending: Promise<Auth> | undefined;

/** The shared Better Auth instance. A failed start is not remembered, so the next call retries. */
export function getAuth(): Promise<Auth> {
	pending ??= create().catch((error) => {
		pending = undefined;
		throw error;
	});
	return pending;
}

/** How long a per-IP request count is kept after its last request. The longest count window is a minute. */
export const RATE_LIMIT_KEEP_MS = 10 * 60 * 1000;

/**
 * Deletes what Better Auth leaves behind: codes past their expiry (with the address they were for) and per-IP
 * counts older than RATE_LIMIT_KEEP_MS. Better Auth only replaces or deletes these when the same address or IP comes
 * back, so this runs on every request for a code. Failures are ignored, and never logged with data.
 */
export async function pruneExpired(): Promise<void> {
	try {
		const db = await getDb();
		await Promise.allSettled([
			sql`delete from "verification" where "expiresAt" < now()`.execute(db),
			sql`delete from "rateLimit" where "lastRequest" < ${Date.now() - RATE_LIMIT_KEEP_MS}`.execute(db)
		]);
	} catch {
		/* the next request for a code tries again */
	}
}
