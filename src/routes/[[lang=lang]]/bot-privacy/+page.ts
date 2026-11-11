import { error } from '@sveltejs/kit';
import { BOT_PRIVACY, BOT_PRIVACY_LOCALES, type BotPrivacyLocale } from '$lib/content/botPrivacy';

/** Only the bot's languages are built: English at /bot-privacy/, then /ru/ and /uk/. */
export const entries = () => [{ lang: '' }, { lang: 'ru' }, { lang: 'uk' }];

export function load({ params }) {
	const locale = params.lang ?? 'en';
	if (!(BOT_PRIVACY_LOCALES as readonly string[]).includes(locale)) error(404);
	// The layout leaves out its own head (title, canonical, language links): this page sets its own.
	return { policy: BOT_PRIVACY[locale as BotPrivacyLocale], ownHead: true };
}
