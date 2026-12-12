import { expect, it } from 'vitest';
import { MIN_BIRTH_DATE } from '$lib/time/dates';
import { LOCALES, loadMessages } from './index';

it.each(LOCALES)('%s shows the birth form minimum year in both date errors', async (locale) => {
	const { form } = await loadMessages(locale);
	const year = MIN_BIRTH_DATE.slice(0, 4);
	expect(form.tooEarly).toContain(year);
	expect(form.outOfRange).toContain(year);
	expect(form.outOfRange).not.toMatch(/1800|2399/);
});
