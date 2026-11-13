import { describe, expect, it } from 'vitest';
import { BOT_PRIVACY, BOT_PRIVACY_CONTACT, BOT_PRIVACY_LOCALES } from './botPrivacy';

const all = (lang: (typeof BOT_PRIVACY_LOCALES)[number]) => {
	const p = BOT_PRIVACY[lang];
	return [p.title, p.updated, ...p.sections.flatMap((s) => [s.heading, ...s.body])];
};

describe('BOT_PRIVACY', () => {
	it('has English, Russian and Ukrainian', () => {
		expect(Object.keys(BOT_PRIVACY).sort()).toEqual(['en', 'ru', 'uk']);
		expect([...BOT_PRIVACY_LOCALES].sort()).toEqual(['en', 'ru', 'uk']);
	});
	it('gives every language the same sections, each with text', () => {
		const n = BOT_PRIVACY.en.sections.length;
		for (const lang of BOT_PRIVACY_LOCALES) {
			const { sections } = BOT_PRIVACY[lang];
			expect(sections).toHaveLength(n);
			for (const s of sections) {
				expect(s.heading.trim()).not.toBe('');
				expect(s.body.length).toBeGreaterThan(0);
			}
			// Paragraph for paragraph, so a translation cannot quietly drop a statement.
			expect(sections.map((s) => s.body.length)).toEqual(BOT_PRIVACY.en.sections.map((s) => s.body.length));
		}
	});
	it('uses no long dashes', () => {
		for (const lang of BOT_PRIVACY_LOCALES) for (const t of all(lang)) expect(t).not.toMatch(/[—–]/);
	});
	it('mentions /delete and /chart in every language', () => {
		for (const lang of BOT_PRIVACY_LOCALES) {
			const text = all(lang).join('\n');
			expect(text).toContain('/delete');
			expect(text).toContain('/chart');
		}
	});
	it('gives the contact address in every language', () => {
		expect(BOT_PRIVACY_CONTACT).toBe('privacy@natalview.com');
		for (const lang of BOT_PRIVACY_LOCALES) expect(all(lang).join('\n')).toContain(BOT_PRIVACY_CONTACT);
	});
	it('says the daily totals hold no user id and no birth data, in every language', () => {
		const words = { en: ['totals', 'no user id'], ru: ['итоги', 'id пользователя'], uk: ['підсумки', 'id користувача'] } as const;
		for (const lang of BOT_PRIVACY_LOCALES) {
			const text = all(lang).join('\n');
			for (const w of words[lang]) expect(text).toContain(w);
		}
	});
	it('names Anthropic and the site in every language', () => {
		for (const lang of BOT_PRIVACY_LOCALES) {
			const text = all(lang).join('\n');
			expect(text).toContain('Anthropic');
			expect(text).toContain('natalview.com');
		}
	});
	it('has a readings and questions section in every language', () => {
		const words = { en: ['Readings and questions', 'Anthropic', 'no payment records'], ru: ['Разборы и вопросы', 'Anthropic', 'не хранит записей'], uk: ['Розбори й запитання', 'Anthropic', 'не зберігає записів'] } as const;
		for (const lang of BOT_PRIVACY_LOCALES) {
			const p = BOT_PRIVACY[lang];
			expect(p.sections.map((s) => s.heading)).toContain(words[lang][0]);
			const text = all(lang).join('\n');
			expect(text).toContain(words[lang][2]);
		}
	});
	it('says Anthropic gets the computed charts and the question, not the birth date, time or place', () => {
		const words = {
			en: ['computes your chart', 'gets only the computed chart or charts', 'if you ask a question, the text of that question', 'does not get a birth date, time or place'],
			ru: ['рассчитывается твоя карта', 'получает только рассчитанную карту или обе карты', 'а если ты задаёшь вопрос, то и текст этого вопроса', 'Даты, времени и места рождения он не получает'],
			uk: ['розраховується твоя карта', 'отримує лише розраховану карту або обидві карти', 'а якщо ти ставиш запитання, то й текст цього запитання', 'Дати, часу й місця народження він не отримує']
		} as const;
		for (const lang of BOT_PRIVACY_LOCALES) {
			const heading = { en: 'Readings and questions', ru: 'Разборы и вопросы', uk: 'Розбори й запитання' }[lang];
			const paid = BOT_PRIVACY[lang].sections.find((s) => s.heading === heading)!;
			const text = paid.body.join('\n');
			for (const w of words[lang]) expect(text).toContain(w);
		}
	});
	it('says the question is not kept, is counted for the daily limit, and /delete keeps that count', () => {
		const words = {
			en: ['Your question is not kept.', 'in the last 24 hours', 'deleting doesn’t reset the daily limit'],
			ru: ['Твой вопрос не хранится.', 'за последние 24 часа', 'удаление не сбрасывало дневной лимит'],
			uk: ['Твоє запитання не зберігається.', 'за останні 24 години', 'видалення не скидало денний ліміт']
		} as const;
		for (const lang of BOT_PRIVACY_LOCALES) {
			const text = all(lang).join('\n');
			for (const w of words[lang]) expect(text).toContain(w);
		}
	});
});
