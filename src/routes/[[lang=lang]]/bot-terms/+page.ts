import { error } from '@sveltejs/kit';
import { BOT_TERMS, BOT_TERMS_LOCALES, type BotTermsLocale } from '$lib/content/botTerms';

/** Only the bot's languages are built: English at /bot-terms/, then /ru/ and /uk/. */
export const entries = () => [{ lang: '' }, { lang: 'ru' }, { lang: 'uk' }];

export function load({ params }) {
	const locale = params.lang ?? 'en';
	if (!(BOT_TERMS_LOCALES as readonly string[]).includes(locale)) error(404);
	// The layout leaves out its own head (title, canonical, language links): this page sets its own.
	return { terms: BOT_TERMS[locale as BotTermsLocale], ownHead: true };
}
