import { building } from '$app/environment';
import { isLocale } from '$lib/i18n/locales';
import { pageHtml } from '$lib/i18n/pageHtml';
import { assertMailConfigured } from '$lib/server/auth/mail';
import { isNotConfigured } from '$lib/server/notConfigured';
import { json, type Handle, type RequestEvent } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';

/**
 * The requests that use the account; everything else (the pages, /api/reading, the bot's /api/chart*) never loads it.
 * /api/auth/* has no SvelteKit route (the hook answers it), so it is matched on the path as sent, which is what Better
 * Auth's router matches too. The routes that read locals.user are matched on SvelteKit's route instead, which is
 * found on the decoded path: /api/peop%6Ce is /api/people to the router, so it must be gated like it.
 */
function usesAccount(event: RequestEvent): boolean {
	// Widened: the generated type lists only the routes that exist now.
	const route: string | null = event.route.id;
	return (
		event.url.pathname.startsWith('/api/auth/') ||
		(route !== null && (route === '/api/people' || route.startsWith('/api/people/') || route.startsWith('/api/account/')))
	);
}

/** Better Auth mails the code in the background and answers success even when sending fails, so mail is checked first. */
const SEND_CODE = '/api/auth/email-otp/send-verification-otp';

/** Answers /api/auth/* with Better Auth, and tells the other account routes who is signed in (locals.user). */
const account: Handle = async ({ event, resolve }) => {
	if (building || !usesAccount(event)) return resolve(event);
	const path = event.url.pathname;
	try {
		if (path === SEND_CODE) assertMailConfigured();
		// Loaded here, not at the top: the functions that never touch the account don't evaluate Better Auth.
		const { getAuth } = await import('$lib/server/auth/auth');
		const auth = await getAuth();
		// Not Better Auth's svelteKitHandler: it only answers when the request's host is baseURL's, so a preview's
		// deployment address (another host than its branch address) would get a 404. The path is already checked above.
		if (path.startsWith('/api/auth/')) return await auth.handler(event.request);
		const session = await auth.api.getSession({ headers: event.request.headers });
		event.locals.user = session ? { id: session.user.id, email: session.user.email ?? null } : null;
	} catch (e) {
		// The server isn't set up for accounts (a preview without a database, say): pages keep working signed out.
		if (isNotConfigured(e)) return json({ error: 'unavailable' }, { status: 503 });
		throw e;
	}
	return resolve(event);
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
