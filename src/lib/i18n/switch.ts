import { pagePath, type Locale, type SitePage } from './locales';

/** Address of the same page in another language, keeping the query and the chart after "#". */
export const switchHref = (target: Locale, hash: string, search = '', page: SitePage = 'home') => `${pagePath(target, page)}${search}${hash}`;

/**
 * The "#…" to take along when switching language: the address's own, or, for a chart cast from the form
 * (whose address has no "#"), the chart on screen.
 */
export const carryHash = (hash: string, chartFragment: string | null) => hash || (chartFragment ? `#${chartFragment}` : '');
