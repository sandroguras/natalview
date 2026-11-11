import { describe, expect, it } from 'vitest';
import { withoutTelegramParams } from './telegram';
import { parseShort } from './short';

const CHART = '#1992-06-03_0740_lisbon-2267057';

describe('withoutTelegramParams', () => {
	it('drops parameters appended with &', () => {
		const out = withoutTelegramParams(`${CHART}&tgWebAppData=a%3Db&tgWebAppVersion=8.0`);
		expect(out).toBe(CHART);
		expect(parseShort(out)).not.toBeNull();
	});
	it('drops parameters appended with ?', () => {
		const out = withoutTelegramParams(`${CHART}?tgWebAppData=a&tgWebAppPlatform=ios`);
		expect(out).toBe(CHART);
		expect(parseShort(out)).not.toBeNull();
	});
	it('returns an empty hash when only Telegram parameters are there', () => {
		expect(withoutTelegramParams('#tgWebAppData=a&tgWebAppThemeParams=%7B%7D')).toBe('');
	});
	it('leaves fragments without Telegram parameters unchanged', () => {
		for (const h of ['', '#', CHART, '#compatibility', '#1992-06-03_0740_lisbon-2267057~1990-01-02_x_paris-2988507']) {
			expect(withoutTelegramParams(h)).toBe(h);
		}
	});
});
