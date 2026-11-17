import { beforeEach, describe, expect, it, vi } from 'vitest';

const vercelTrack = vi.fn();
vi.mock('@vercel/analytics', () => ({ track: vercelTrack }));

const { track, setAnalyticsLang } = await import('./analytics');

describe('track', () => {
	beforeEach(() => vercelTrack.mockClear());

	it('forwards the event name and props, with the site language', () => {
		track('cast', { zodiac: 'tropical' });
		expect(vercelTrack).toHaveBeenCalledTimes(1);
		expect(vercelTrack).toHaveBeenCalledWith('cast', { zodiac: 'tropical', lang: 'en' });
	});

	it('tags events with the language the page is in', () => {
		setAnalyticsLang('ru');
		track('reading_save');
		expect(vercelTrack).toHaveBeenCalledWith('reading_save', { lang: 'ru' });
		setAnalyticsLang('en');
	});

	it('refuses props that look like a birth date', () => {
		expect(() => track('cast', { note: '1990-03-10' })).toThrow();
		expect(vercelTrack).not.toHaveBeenCalled();
	});

	it('refuses props that look like a time of day', () => {
		expect(() => track('reading_save', { note: '7:40' })).toThrow();
		expect(vercelTrack).not.toHaveBeenCalled();
	});

	it('refuses props that hold an email address', () => {
		expect(() => track('sign_in_done', { method: 'anna@example.com' })).toThrow();
		expect(vercelTrack).not.toHaveBeenCalled();
	});
});

describe('account events', () => {
	it('exist', async () => {
		const { ANALYTICS_EVENTS } = await import('./analytics');
		for (const e of ['sign_in_start', 'sign_in_code_sent', 'sign_in_done', 'sign_out', 'account_delete']) expect(ANALYTICS_EVENTS).toContain(e);
	});
});

describe('scrubUrl', () => {
	it('drops the share-link fragment that carries birth data', async () => {
		const { scrubUrl } = await import('./analytics');
		expect(scrubUrl('https://natalview.com/#eyJ2IjoxLCJkYXRlIjoi')).toBe('https://natalview.com/');
	});
	it('keeps a URL without a fragment', async () => {
		const { scrubUrl } = await import('./analytics');
		expect(scrubUrl('https://natalview.com/?ref=reddit')).toBe('https://natalview.com/?ref=reddit');
	});
	it('scrubs the URL of every outgoing analytics event', async () => {
		const { beforeSend } = await import('./analytics');
		expect(beforeSend({ type: 'event', url: 'https://x.app/#secret' })).toEqual({ type: 'event', url: 'https://x.app/' });
	});
});

describe('Vedic events', () => {
	it('exist', async () => {
		const { ANALYTICS_EVENTS } = await import('./analytics');
		expect(ANALYTICS_EVENTS).toContain('vedic_style');
		for (const e of ['sky_on', 'sky_move', 'sky_pick']) expect(ANALYTICS_EVENTS).toContain(e);
	});
});

describe('pair events', () => {
	beforeEach(() => vercelTrack.mockClear());

	it('exist', async () => {
		const { ANALYTICS_EVENTS } = await import('./analytics');
		for (const e of ['pair_start', 'pair_cast', 'open_shared_pair', 'share_pair', 'tab_switch']) expect(ANALYTICS_EVENTS).toContain(e);
	});

	it('never carry a date, a time or a sign name', async () => {
		const { pairFixture } = await import('$lib/astro/__fixtures__/pair');
		const { pairCastProps, pairStartProps } = await import('$lib/share/pairState');
		const { pairA } = await pairFixture();
		const BIRTH_DATA = /\d{4}-\d{2}|\d{2}:\d{2}|Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces/;
		// What the page sends for the test pair: B is cast with A's settings.
		const sent: [Parameters<typeof track>[0], Record<string, string>][] = [
			['pair_start', pairStartProps('top')],
			['pair_start', pairStartProps('bottom')],
			['pair_cast', pairCastProps(pairA.input.settings)],
			// The Share drawer's props for a pair picture: network, format, place.
			['share_pair', { network: 'telegram', format: 'tall', place: 'top' }],
			['share_pair', { network: 'download', format: 'instagram', place: 'bottom' }]
		];
		for (const [event, props] of sent) {
			expect(JSON.stringify(props)).not.toMatch(BIRTH_DATA);
			track(event, props);
		}
		track('open_shared_pair');
		expect(vercelTrack).toHaveBeenCalledTimes(sent.length + 1);
	});
});
