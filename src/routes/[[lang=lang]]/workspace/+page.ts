import { LOCALES } from '$lib/i18n/locales';

/** One prerendered workspace per language: "/workspace/" for English, "/ru/workspace/", "/ja/workspace/" … for the rest. */
export const entries = () => [{ lang: '' }, ...LOCALES.filter((l) => l !== 'en').map((lang) => ({ lang }))];

/** The layout leaves out its own head (the home page's title, canonical and language links): this page sets its own. */
export const load = () => ({ ownHead: true });
