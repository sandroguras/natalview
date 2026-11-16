import { building } from '$app/environment';
import { isLocale } from '$lib/i18n/locales';
import { pageHtml } from '$lib/i18n/pageHtml';
import { AuthNotConfiguredError, getAuth } from '$lib/server/auth/auth';
import { MailNotConfiguredError, assertMailConfigured } from '$lib/server/auth/mail';
import { DbNotConfiguredError } from '$lib/server/db/db';
import { json, type Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';

/** The paths that use the account. Everything else (the pages, /api/reading, the bot's /api/chart*) never touches it. */
function usesAccount(path: string): boolean {
	return (
		path.startsWith('/api/auth/') || path.startsWith('/api/account/') || path === '/api/people' || path.startsWith('/api/people/')
	);
}

/** Better Auth mails the code in the background and answers success even when sending fails, so mail is checked first. */
const SEND_CODE = '/api/auth/email-otp/send-verification-otp';

const isSetupError = (e: unknown) =>
	e instanceof DbNotConfiguredError || e instanceof AuthNotConfiguredError || e instanceof MailNotConfiguredError;

/** Answers /api/auth/* with Better Auth, and tells the other account routes who is signed in (locals.user). */
const account: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;
	if (building || !usesAccount(path)) return resolve(event);
	try {
		if (path === SEND_CODE) assertMailConfigured();
		const auth = await getAuth();
		// Not Better Auth's svelteKitHandler: it only answers when the request's host is baseURL's, so a preview's
		// branch address (another host than VERCEL_URL) would get a 404. The path is already checked above.
		if (path.startsWith('/api/auth/')) return await auth.handler(event.request);
		const session = await auth.api.getSession({ headers: event.request.headers });
		event.locals.user = session ? { id: session.user.id, email: session.user.email ?? null } : null;
	} catch (e) {
		// The server isn't set up for accounts (a preview without a database, say): pages keep working signed out.
		if (isSetupError(e)) return json({ error: 'unavailable' }, { status: 503 });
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
