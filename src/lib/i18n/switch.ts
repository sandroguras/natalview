import { localePath, type Locale } from './locales';

/** Address of the same page in another language, keeping the query and the chart after "#". */
export const switchHref = (target: Locale, hash: string, search = '') => `${localePath(target)}${search}${hash}`;
