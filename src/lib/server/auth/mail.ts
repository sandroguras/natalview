import { dev } from '$app/environment';
import { getRequestEvent } from '$app/server';
import { env } from '$env/dynamic/private';
import { isLocale, type Locale } from '$lib/i18n/locales';
import { mailText } from './mailText';

/** Thrown when there is no way to send mail: no RESEND_API_KEY outside local development. */
export class MailNotConfiguredError extends Error {
	constructor() {
		super('RESEND_API_KEY is not set');
		this.name = 'MailNotConfiguredError';
	}
}

const DEFAULT_FROM = 'NatalView <hello@natalview.com>';

/** Throws MailNotConfiguredError when sendCode could not send anything. */
export function assertMailConfigured(): void {
	if (!env.RESEND_API_KEY && !dev) throw new MailNotConfiguredError();
}

/**
 * Mails a sign-in code through Resend. In local development without a key the code is printed instead.
 * Errors never carry the address or the code (Better Auth logs them).
 */
export async function sendCode(to: string, code: string, locale: Locale): Promise<void> {
	const key = env.RESEND_API_KEY;
	if (!key) {
		assertMailConfigured();
		console.info('[dev mail]', to, code);
		return;
	}
	const { subject, text, html } = mailText(locale, code);
	const response = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
		body: JSON.stringify({ from: env.MAIL_FROM || DEFAULT_FROM, to: [to], subject, text, html }),
		signal: AbortSignal.timeout(10_000)
	});
	// Only the status: Resend's answer can quote the address.
	if (!response.ok) throw new Error(`Resend answered ${response.status}`);
}

/** The language the browser asked for in the x-natal-lang header; English when there is none or outside a request. */
export function requestLocale(): Locale {
	try {
		const lang = getRequestEvent().request.headers.get('x-natal-lang');
		return isLocale(lang) ? lang : 'en';
	} catch {
		return 'en';
	}
}
