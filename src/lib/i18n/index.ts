import en from './messages/en';
import type { Locale } from './locales';

export * from './locales';

/** The shape every language's messages follow: the English file is the source. */
export type Messages = typeof en;

const files = import.meta.glob<{ default: Messages }>('./messages/*.ts');

/** Messages for a language; English when that language has no file yet. */
export async function loadMessages(locale: Locale): Promise<Messages> {
	const load = files[`./messages/${locale}.ts`];
	return load ? (await load()).default : en;
}
