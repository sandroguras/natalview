import type { SitePage } from '$lib/i18n/locales';
import type { Pill } from './homeTabs';

/** The four tools, in the order every switch and link row shows them. */
export const PILLS: readonly Pill[] = ['single', 'pair', 'vedic', 'map'];

/** The page each tool belongs to. */
export const PILL_PAGE: Record<Pill, SitePage> = {
	single: 'home',
	pair: 'compatibility',
	vedic: 'vedic',
	map: 'astrocartography'
};

/** The tools a page links to at its bottom: all but its own. */
export const otherPills = (page: SitePage): Pill[] => PILLS.filter((key) => PILL_PAGE[key] !== page);

/** A pill that opens a tab of the home page in place when that page is already open. */
export const isInPage = (page: SitePage, key: Pill): boolean =>
	(page === 'home' || page === 'compatibility') && (key === 'single' || key === 'pair');
