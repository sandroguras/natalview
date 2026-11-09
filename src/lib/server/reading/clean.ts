// A safety net for a known model slip: a Chinese or Japanese word leaking into a reading in another language
// ("для одного是 простая мысль"). The prompt forbids it; this removes any that still get through.
import type { Locale } from '$lib/i18n/locales';
import type { ReadingSection } from '$lib/reading/types';

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+/gu;
const KEEPS_CJK = new Set<Locale>(['zh', 'ja']);

/** The text without Chinese or Japanese characters (for every language but those two), with the gap closed up. */
export function cleanReadingText(text: string, locale: Locale): string {
	if (KEEPS_CJK.has(locale) || !CJK.test(text)) return text;
	CJK.lastIndex = 0;
	return text.replace(CJK, '').replace(/ {2,}/g, ' ').replace(/ ([,.;:!?])/g, '$1').trim();
}

export function cleanSection(s: ReadingSection, locale: Locale): ReadingSection {
	const c = (t: string) => cleanReadingText(t, locale);
	return { ...s, heading: c(s.heading), paragraphs: s.paragraphs.map(c), strengths: s.strengths.map(c), watchOut: s.watchOut.map(c) };
}
