import { describe, expect, it } from 'vitest';
import en from '$lib/i18n/messages/en';
import { NETWORKS, networkUrl, shareText } from './social';

const URL_ = 'https://example.test/#1990-03-10_0915_kyiv-703448';

describe('shareText', () => {
	it('names Sun, Moon and Rising', () => {
		expect(shareText({ sun: 'Gemini', moon: 'Taurus', rising: 'Leo' }, en)).toBe('My natal chart: Sun in Gemini, Moon in Taurus, Leo rising.');
	});
	it('leaves Rising out when the birth time is unknown', () => {
		expect(shareText({ sun: 'Aries', moon: 'Pisces' }, en)).toBe('My natal chart: Sun in Aries, Moon in Pisces.');
	});
});

describe('networkUrl', () => {
	const text = 'My natal chart: Sun in Gemini.';
	const params = (u: string) => new URL(u).searchParams;

	it('X gets the text and the link separately', () => {
		const u = networkUrl('x', URL_, text);
		expect(u.startsWith('https://x.com/intent/post?')).toBe(true);
		expect(params(u).get('text')).toBe(text);
		expect(params(u).get('url')).toBe(URL_);
	});
	it('Reddit gets the link and a title', () => {
		const u = networkUrl('reddit', URL_, text);
		expect(u.startsWith('https://www.reddit.com/submit?')).toBe(true);
		expect(params(u).get('url')).toBe(URL_);
		expect(params(u).get('title')).toBe(text);
	});
	it('Facebook gets only the link', () => {
		expect(params(networkUrl('facebook', URL_, text)).get('u')).toBe(URL_);
	});
	it('Telegram gets the link and the text', () => {
		const u = networkUrl('telegram', URL_, text);
		expect(u.startsWith('https://t.me/share/url?')).toBe(true);
		expect(params(u).get('url')).toBe(URL_);
		expect(params(u).get('text')).toBe(text);
	});
	it('WhatsApp and Threads get the text with the link after it', () => {
		expect(params(networkUrl('whatsapp', URL_, text)).get('text')).toBe(`${text} ${URL_}`);
		const t = networkUrl('threads', URL_, text);
		expect(t.startsWith('https://www.threads.com/intent/post?')).toBe(true);
		expect(params(t).get('text')).toBe(`${text} ${URL_}`);
	});
	it('keeps the # of the share link inside the parameter, so the chart survives', () => {
		for (const n of NETWORKS) {
			const u = networkUrl(n.id, URL_, text);
			expect(u).not.toContain('#');
		}
	});
});
