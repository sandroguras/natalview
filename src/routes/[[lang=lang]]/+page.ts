import { LOCALES } from '$lib/i18n/locales';

/** One prerendered page per language: "/" for English, "/ru/", "/ja/" … for the rest. */
export const entries = () => [{ lang: '' }, ...LOCALES.filter((l) => l !== 'en').map((lang) => ({ lang }))];
