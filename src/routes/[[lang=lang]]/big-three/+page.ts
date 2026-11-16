import { LOCALES } from '$lib/i18n/locales';

/** One prerendered Big three page per language: "/big-three/" for English, "/ru/big-three/" … for the rest. */
export const entries = () => [{ lang: '' }, ...LOCALES.filter((l) => l !== 'en').map((lang) => ({ lang }))];
