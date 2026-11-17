import { building } from '$app/environment';
import { isLocale } from '$lib/i18n/locales';
import { pageHtml } from '$lib/i18n/pageHtml';
import { assertMailConfigured } from '$lib/server/auth/mail';
import { isNotConfigured } from '$lib/server/notConfigured';
import { json, type Handle, type RequestEvent } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';

/** The routes besides /api/people that read locals.user. /api/billing/webhook is Stripe's own call and is not one. */
const ACCOUNT_ROUTES = new Set(['/api/billing/checkout', '/api/billing/portal', '/api/billing/sync', '/api/billing/status', '/api/reading']);

/**
 * The requests that use the account; everything else (the pages, the bot's /api/chart*, and
 * /api/account/options, which reads settings only) never loads it.
 * /api/auth/* has no SvelteKit route (the hook answers it), so it is matched on the path as sent, which is what Better
 * Auth's router matches too. The routes that read locals.user are matched on SvelteKit's route instead, which is
 * found on the decoded path: /api/peop%6Ce is /api/people to the router, so it must be gated like it.
 */
function usesAccount(event: RequestEvent): boolean {
	// Widened: the generated type lists only the routes that exist now.
	const route: string | null = event.route.id;
	return (
		event.url.pathname.startsWith('/api/auth/') ||
		(route !== null && (route === '/api/people' || route.startsWith('/api/people/') || ACCOUNT_ROUTES.has(route)))
	);
}

/** Better Auth mails the code in the background and answers success even when sending fails, so mail is checked first. */
const SEND_CODE = '/api/auth/email-otp/send-verification-otp';
const GET_SESSION = '/api/auth/get-session';

/**
 * Better Auth's session cookie, with the __Secure- prefix it adds on an https base URL (or in production without
 * one). The site sets no cookie prefix or name of its own (see options.ts).
 */
const SESSION_COOKIE = /(?:^|;)\s*(?:__Secure-)?better-auth\.session_token=/;

/** Every account answer is one visitor's own: never kept by a browser or a cache on the way. */
const unavailable = () => json({ error: 'unavailable' }, { status: 503, headers: { 'cache-control': 'private, no-store' } });

/** Answers /api/auth/* with Better Auth, and tells the other account routes who is signed in (locals.user). */
const account: Handle = async ({ event, resolve }) => {
	if (building || !usesAccount(event)) return resolve(event);
	const path = event.url.pathname;
	// Every page asks who is signed in. Without a session cookie nobody is, so the answer needs neither Better Auth nor
	// the database: a visitor who never signs in costs no database work.
	if (path === GET_SESSION && event.request.method === 'GET' && !SESSION_COOKIE.test(event.request.headers.get('cookie') ?? '')) {
		return json(null, { headers: { 'cache-control': 'private, no-store' } });
	}
	// The same for every other route that only reads who is signed in.
	const hasCookie = SESSION_COOKIE.test(event.request.headers.get('cookie') ?? '');
	if (!path.startsWith('/api/auth/') && !hasCookie) {
		event.locals.user = null;
		const response = await resolve(event);
		if (!response.headers.has('cache-control')) response.headers.set('cache-control', 'private, no-store');
		return response;
	}
	try {
		if (path === SEND_CODE) assertMailConfigured();
		// Loaded here, not at the top: the functions that never touch the account don't evaluate Better Auth.
		const { getAuth, pruneExpired } = await import('$lib/server/auth/auth');
		const auth = await getAuth();
		// Not Better Auth's svelteKitHandler: it only answers when the request's host is baseURL's, so a preview's
		// deployment address (another host than its branch address) would get a 404. The path is already checked above.
		if (path === SEND_CODE) {
			await pruneExpired();
			const response = await auth.handler(event.request);
			// The mail failed (sendCodeForRequest in auth.ts marked it): Better Auth answered success all the same.
			return event.locals.mailFailed ? unavailable() : response;
		}
		if (path.startsWith('/api/auth/')) return await auth.handler(event.request);
		const session = await auth.api.getSession({ headers: event.request.headers });
		event.locals.user = session ? { id: session.user.id, email: session.user.email ?? null } : null;
	} catch (e) {
		// The server isn't set up for accounts (a preview without a database, say): pages keep working signed out.
		if (isNotConfigured(e)) return unavailable();
		throw e;
	}
	const response = await resolve(event);
	// One user's own answer, SvelteKit's own 405 for another method included: never kept by a cache on the way.
	if (!response.headers.has('cache-control')) response.headers.set('cache-control', 'private, no-store');
	return response;
};

/** Runs while pages are prerendered: fills the page shell for the page's language (see pageHtml). */
const pageShell: Handle = ({ event, resolve }) => {
	const lang = event.params.lang;
	const locale = isLocale(lang) ? lang : 'en';
	return resolve(event, {
		transformPageChunk: ({ html }) => pageHtml(html, locale)
	});
};

export const handle = sequence(account, pageShell);
