import { LOCALES } from '$lib/i18n/locales';

/** The home page opened on Compatibility, in every language: "/compatibility/", "/ru/compatibility/" … */
export const entries = () => [{ lang: '' }, ...LOCALES.filter((l) => l !== 'en').map((lang) => ({ lang }))];
