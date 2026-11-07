import { describe, expect, it } from 'vitest';
import { NETWORKS, networkUrl } from './social';

const URL_ = 'https://example.test/#1990-03-10_0915_kyiv-703448';

describe('networkUrl', () => {
	const params = (u: string) => new URL(u).searchParams;

	it('X gets the link', () => {
		const u = networkUrl('x', URL_);
		expect(u.startsWith('https://x.com/intent/post?')).toBe(true);
		expect(params(u).get('url')).toBe(URL_);
		expect(params(u).has('text')).toBe(false);
	});
	it('Reddit gets the link', () => {
		const u = networkUrl('reddit', URL_);
		expect(u.startsWith('https://www.reddit.com/submit?')).toBe(true);
		expect(params(u).get('url')).toBe(URL_);
	});
	it('Facebook gets the link', () => {
		expect(params(networkUrl('facebook', URL_)).get('u')).toBe(URL_);
	});
	it('Telegram gets the link and no text', () => {
		const u = networkUrl('telegram', URL_);
		expect(u.startsWith('https://t.me/share/url?')).toBe(true);
		expect(params(u).get('url')).toBe(URL_);
		expect(params(u).has('text')).toBe(false);
	});
	it('WhatsApp and Threads get the link as the text', () => {
		expect(params(networkUrl('whatsapp', URL_)).get('text')).toBe(URL_);
		const t = networkUrl('threads', URL_);
		expect(t.startsWith('https://www.threads.com/intent/post?')).toBe(true);
		expect(params(t).get('text')).toBe(URL_);
	});
	it('keeps the # of the share link inside the parameter, so the chart survives', () => {
		for (const n of NETWORKS) expect(networkUrl(n.id, URL_)).not.toContain('#');
	});
});
