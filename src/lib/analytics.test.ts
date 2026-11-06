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
		track('copy_ai');
		expect(vercelTrack).toHaveBeenCalledWith('copy_ai', { lang: 'ru' });
		setAnalyticsLang('en');
	});

	it('refuses props that look like a birth date', () => {
		expect(() => track('cast', { note: '1990-03-10' })).toThrow();
		expect(vercelTrack).not.toHaveBeenCalled();
	});

	it('refuses props that look like a time of day', () => {
		expect(() => track('copy_ai', { note: '7:40' })).toThrow();
		expect(vercelTrack).not.toHaveBeenCalled();
	});
});

describe('scrubUrl', () => {
	it('drops the share-link fragment that carries birth data', async () => {
		const { scrubUrl } = await import('./analytics');
		expect(scrubUrl('https://project-webway.vercel.app/#eyJ2IjoxLCJkYXRlIjoi')).toBe('https://project-webway.vercel.app/');
	});
	it('keeps a URL without a fragment', async () => {
		const { scrubUrl } = await import('./analytics');
		expect(scrubUrl('https://project-webway.vercel.app/?ref=reddit')).toBe('https://project-webway.vercel.app/?ref=reddit');
	});
	it('scrubs the URL of every outgoing analytics event', async () => {
		const { beforeSend } = await import('./analytics');
		expect(beforeSend({ type: 'event', url: 'https://x.app/#secret' })).toEqual({ type: 'event', url: 'https://x.app/' });
	});
});
