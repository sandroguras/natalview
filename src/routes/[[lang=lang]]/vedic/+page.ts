import { LOCALES } from '$lib/i18n/locales';

/** One prerendered Vedic page per language: "/vedic/" for English, "/ru/vedic/", "/ja/vedic/" … for the rest. */
export const entries = () => [{ lang: '' }, ...LOCALES.filter((l) => l !== 'en').map((lang) => ({ lang }))];
