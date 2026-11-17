import { describe, expect, it } from 'vitest';
import { LOCALES } from '$lib/i18n/locales';
import { mailText } from './mailText';

const DASH = /[—–]/;

describe('mailText', () => {
	it('English subject puts the code first', () => {
		expect(mailText('en', '123456').subject).toBe('123456 is your NatalView code');
	});

	for (const locale of LOCALES) {
		it(`${locale}: the code is in the subject, the text and the html, with no long dashes`, () => {
			const mail = mailText(locale, '123456');
			expect(mail.subject.startsWith('123456')).toBe(true);
			expect(mail.text).toContain('123456');
			expect(mail.html).toContain('123456');
			for (const part of [mail.subject, mail.text, mail.html]) expect(part).not.toMatch(DASH);
		});
	}

	it('every language has its own words (none fell back to English)', () => {
		const english = mailText('en', '1').text;
		for (const locale of LOCALES.filter((l) => l !== 'en')) expect(mailText(locale, '1').text).not.toBe(english);
	});
});
