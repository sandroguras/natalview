import type { ParamMatcher } from '@sveltejs/kit';
import { isLocale } from '$lib/i18n/locales';

/** /ru/, /ja/ …; English has no prefix, so "en" is not a valid segment. */
export const match: ParamMatcher = (param) => isLocale(param) && param !== 'en';
