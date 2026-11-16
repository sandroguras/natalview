import { dev } from '$app/environment';
import { getRequestEvent } from '$app/server';
import { env } from '$env/dynamic/private';
import { getDb } from '$lib/server/db/db';
import { betterAuth } from 'better-auth';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { AuthNotConfiguredError } from '../notConfigured';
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

/** natalview.com always; a preview's own two addresses on a preview; the local dev server in dev. Nothing wider. */
function trustedOrigins(): string[] {
	const origins = ['https://natalview.com'];
	if (!isProduction()) {
		for (const host of [env.VERCEL_URL, env.VERCEL_BRANCH_URL]) if (host) origins.push(`https://${host}`);
	}
	if (dev) origins.push('http://localhost:5173');
	return origins;
}

async function create() {
	// Checked before anything else: Better Auth would quietly fall back to a built-in secret.
	const secret = env.BETTER_AUTH_SECRET || (dev ? DEV_SECRET : '');
	if (!secret) throw new AuthNotConfiguredError();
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
		sendCode: (to, code) => sendCode(to, code, requestLocale())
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
