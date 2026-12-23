import { render } from 'svelte/server';
import { expect, it } from 'vitest';
import { LOCALES, SITE_PAGES, pagePath } from '$lib/i18n/locales';
import LanguageSwitcher from './LanguageSwitcher.svelte';

it.each(SITE_PAGES)('prerenders the closed language menu with links for %s', (page) => {
	const { body } = render(LanguageSwitcher, { props: { page } });
	expect(body).toMatch(/<ul[^>]*\bhidden\b/);
	const hrefs = [...body.matchAll(/<a\s[^>]*?href="([^"]+)"/g)].map((m) => m[1]);
	expect(hrefs).toEqual(LOCALES.map((locale) => pagePath(locale, page)));
});
