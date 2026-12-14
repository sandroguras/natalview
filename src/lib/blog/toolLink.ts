import { createAttachmentKey } from 'svelte/attachments';
import { pagePath, type SitePage } from '$lib/i18n/locales';
import { visitor } from '$lib/i18n/visitor.svelte';
import { warmOnReach } from '$lib/ui/warm';

const warmed = createAttachmentKey();

/**
 * What a link from an article to one of the tools needs: `<a {...toolLink('vedic')}>`. It leads to the visitor's own
 * language, and with a full page load: that is what sets the page's language, and sends a first visit to the English
 * page on to the browser's language (src/lib/i18n/redirect.ts). The page is fetched ahead, as for the header's links.
 */
export const toolLink = (page: SitePage) => ({
	href: pagePath(visitor.locale, page),
	'data-sveltekit-reload': '',
	'data-warm': '',
	[warmed]: warmOnReach
});
