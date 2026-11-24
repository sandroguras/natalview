import { LOCALES } from '$lib/i18n/locales';

/** One prerendered map page per language: "/astrocartography/" for English, "/ru/astrocartography/" … for the rest. */
export const entries = () => [{ lang: '' }, ...LOCALES.filter((l) => l !== 'en').map((lang) => ({ lang }))];
