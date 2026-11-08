import { describe, expect, it } from 'vitest';
import { networkUrl } from './social';
import { DESKTOP_PAGES, REDDIT_SUBMIT, SHARE_TARGETS, pagesFor, planShare, shareMode } from './sharePlan';

const URL_ = 'https://example.com/#chart-link';

describe('targets', () => {
	it('lists every network people look for, then More', () => {
		expect(SHARE_TARGETS).toEqual(['instagram', 'telegram', 'whatsapp', 'reddit', 'x', 'facebook', 'threads', 'other']);
	});
});

describe('shareMode', () => {
	it('phones get the system share sheet, everything else the computer behaviour', () => {
		expect(shareMode({ fileSheet: true, touch: true })).toBe('sheet');
		expect(shareMode({ fileSheet: true, touch: false })).toBe('desktop');
		expect(shareMode({ fileSheet: false, touch: true })).toBe('desktop');
	});
});

describe('planShare on a phone', () => {
	it('every network but Reddit gets the picture and the chart link through the system sheet', () => {
		for (const t of ['telegram', 'whatsapp', 'x', 'facebook', 'threads', 'other'] as const)
			expect(planShare(t, 'tall', 'sheet', URL_)).toEqual({ kind: 'sheet', picture: 'tall', link: URL_ });
		expect(planShare('telegram', 'instagram', 'sheet', URL_)).toMatchObject({ picture: 'instagram' });
	});
	it('Instagram always gets the 4:5 picture and no link (it would drop it, or post the link instead)', () => {
		expect(planShare('instagram', 'tall', 'sheet', URL_)).toEqual({ kind: 'sheet', picture: 'instagram', link: null });
	});
	it("Reddit gets the picture alone: given text too, its iOS app posts the file's path and the link instead of the picture", () => {
		expect(planShare('reddit', 'tall', 'sheet', URL_)).toEqual({ kind: 'sheet', picture: 'tall', link: null });
		expect(planShare('reddit', 'instagram', 'sheet', URL_)).toEqual({ kind: 'sheet', picture: 'instagram', link: null });
	});
});

describe('planShare on a computer', () => {
	it('copies the picture to paste and opens the network with the chart link already in the post', () => {
		for (const t of ['telegram', 'whatsapp', 'x', 'threads'] as const)
			expect(planShare(t, 'tall', 'desktop', URL_)).toEqual({ kind: 'paste', picture: 'tall', open: networkUrl(t, URL_) });
		expect(planShare('x', 'instagram', 'desktop', URL_)).toMatchObject({ picture: 'instagram' });
	});
	it('Facebook and Reddit open their plain post page: neither takes a link with a pasted picture', () => {
		expect(planShare('facebook', 'tall', 'desktop', URL_)).toEqual({ kind: 'paste', picture: 'tall', open: DESKTOP_PAGES.facebook });
		expect(planShare('reddit', 'tall', 'desktop', URL_)).toEqual({ kind: 'paste', picture: 'tall', open: REDDIT_SUBMIT });
		expect(REDDIT_SUBMIT).toBe('https://www.reddit.com/submit?type=IMAGE');
	});
	it('Instagram takes no pasted picture: the 4:5 one is downloaded and Instagram opened', () => {
		expect(planShare('instagram', 'tall', 'desktop', URL_)).toEqual({ kind: 'download', picture: 'instagram', open: DESKTOP_PAGES.instagram });
	});
	it('More apps uses the browser’s own sheet, with the link', () => {
		expect(planShare('other', 'tall', 'desktop', URL_)).toEqual({ kind: 'sheet', picture: 'tall', link: URL_ });
	});
});

describe('planShare in incognito', () => {
	it('hands no network the link on a phone: the picture alone', () => {
		for (const t of SHARE_TARGETS) expect(planShare(t, 'tall', 'sheet', URL_, true)).toMatchObject({ kind: 'sheet', link: null });
	});
	it('opens each network on a computer without the link in the post', () => {
		for (const t of ['telegram', 'whatsapp', 'x', 'facebook', 'threads', 'reddit'] as const) {
			const a = planShare(t, 'tall', 'desktop', URL_, true);
			expect(a).toEqual({ kind: 'paste', picture: 'tall', open: DESKTOP_PAGES[t] });
			expect(JSON.stringify(a)).not.toContain(encodeURIComponent(URL_));
		}
		expect(planShare('instagram', 'tall', 'desktop', URL_, true)).toEqual({ kind: 'download', picture: 'instagram', open: DESKTOP_PAGES.instagram });
	});
});

describe('pagesFor', () => {
	it('sends the tall picture to Telegram and WhatsApp as pages, which they shrink less', () => {
		expect(pagesFor('telegram', 'tall')).toBe(true);
		expect(pagesFor('whatsapp', 'tall')).toBe(true);
	});
	it('keeps one picture everywhere else, and for the 4:5 picture', () => {
		for (const t of ['instagram', 'reddit', 'x', 'facebook', 'threads', 'other'] as const) expect(pagesFor(t, 'tall')).toBe(false);
		expect(pagesFor('telegram', 'instagram')).toBe(false);
	});
});
