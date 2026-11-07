import { describe, expect, it } from 'vitest';
import { networkUrl } from './social';
import {
	DEFAULT_CHOICE,
	DESKTOP_PAGES,
	REDDIT_SUBMIT,
	SHARE_TARGETS,
	planShare,
	shareMode,
	toggleChoice,
	type ShareChoice
} from './sharePlan';

const URL_ = 'https://example.com/#secret-birth-data';
const TEXT = 'My natal chart';
const img: ShareChoice = { image: true, text: false, hide: false, format: 'tall' };
const both: ShareChoice = { ...img, text: true };
const txt: ShareChoice = { ...img, image: false, text: true };

describe('choice', () => {
	it('defaults to the image only, standard format', () => {
		expect(DEFAULT_CHOICE).toEqual({ image: true, text: false, hide: false, format: 'tall' });
	});
	it('never leaves both ticks off, and unticking the image clears hide', () => {
		expect(toggleChoice(img, 'image')).toEqual(img);
		expect(toggleChoice(txt, 'text')).toEqual(txt);
		expect(toggleChoice(img, 'text')).toEqual(both);
		expect(toggleChoice({ ...both, hide: true }, 'image')).toEqual({ ...txt, hide: false });
	});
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
	it('every network hands the picture to the system sheet; Instagram always the 4:5 one', () => {
		for (const t of ['telegram', 'whatsapp', 'reddit', 'x', 'facebook', 'threads', 'other'] as const)
			expect(planShare(t, img, 'sheet', URL_, TEXT)).toEqual({ kind: 'sheet', picture: 'tall', withText: false });
		expect(planShare('instagram', img, 'sheet', URL_, TEXT)).toEqual({ kind: 'sheet', picture: 'instagram', withText: false });
		expect(planShare('telegram', { ...img, format: 'instagram' }, 'sheet', URL_, TEXT)).toMatchObject({ picture: 'instagram' });
		expect(planShare('telegram', both, 'sheet', URL_, TEXT)).toEqual({ kind: 'sheet', picture: 'tall', withText: true });
	});
	it('with text only, a network opens its own app with the text and link', () => {
		expect(planShare('telegram', txt, 'sheet', URL_, TEXT)).toEqual({ kind: 'compose', url: networkUrl('telegram', URL_, TEXT) });
		expect(planShare('other', txt, 'sheet', URL_, TEXT)).toEqual({ kind: 'sheet', picture: null, withText: true });
		expect(planShare('instagram', txt, 'sheet', URL_, TEXT)).toEqual({ kind: 'disabled', reason: 'instagramNeedsImage' });
	});
});

describe('planShare on a computer', () => {
	it('copies the picture to paste into the post and opens the network, without downloading', () => {
		expect(planShare('reddit', img, 'desktop', URL_, TEXT)).toEqual({ kind: 'paste', picture: 'tall', open: REDDIT_SUBMIT });
		expect(REDDIT_SUBMIT).toBe('https://www.reddit.com/submit?type=IMAGE');
		for (const t of ['telegram', 'whatsapp', 'facebook', 'x', 'threads'] as const)
			expect(planShare(t, img, 'desktop', URL_, TEXT)).toEqual({ kind: 'paste', picture: 'tall', open: DESKTOP_PAGES[t] });
		expect(planShare('x', { ...img, format: 'instagram' }, 'desktop', URL_, TEXT)).toMatchObject({ picture: 'instagram' });
	});
	it('with the text ticked, the text travels in the network link while the picture is in the clipboard', () => {
		for (const t of ['telegram', 'whatsapp', 'x', 'threads'] as const)
			expect(planShare(t, both, 'desktop', URL_, TEXT)).toEqual({ kind: 'paste', picture: 'tall', open: networkUrl(t, URL_, TEXT) });
		const reddit = new URL((planShare('reddit', both, 'desktop', URL_, TEXT) as { open: string }).open);
		expect(reddit.searchParams.get('type')).toBe('IMAGE');
		expect(reddit.searchParams.get('title')).toBe(`${TEXT} ${URL_}`);
		// Facebook takes no text from a link: the picture is pasted, the text has its own Copy button.
		expect(planShare('facebook', both, 'desktop', URL_, TEXT)).toEqual({ kind: 'paste', picture: 'tall', open: DESKTOP_PAGES.facebook });
	});
	it('Instagram on a computer takes no pasted picture: the 4:5 one is downloaded, the text copied', () => {
		expect(planShare('instagram', img, 'desktop', URL_, TEXT)).toEqual({ kind: 'download', picture: 'instagram', copyText: false, open: DESKTOP_PAGES.instagram });
		expect(planShare('instagram', both, 'desktop', URL_, TEXT)).toMatchObject({ kind: 'download', copyText: true });
	});
	it('with text only, opens the network’s share page filled in', () => {
		expect(planShare('whatsapp', txt, 'desktop', URL_, TEXT)).toEqual({ kind: 'compose', url: networkUrl('whatsapp', URL_, TEXT) });
		expect(planShare('instagram', txt, 'desktop', URL_, TEXT)).toEqual({ kind: 'disabled', reason: 'instagramNeedsImage' });
	});
	it('More apps uses the browser’s own sheet', () => {
		expect(planShare('other', img, 'desktop', URL_, TEXT)).toEqual({ kind: 'sheet', picture: 'tall', withText: false });
	});
});

describe('privacy', () => {
	it('never carries the chart link when Text is off', () => {
		for (const t of SHARE_TARGETS)
			for (const mode of ['sheet', 'desktop'] as const)
				for (const c of [img, { ...img, format: 'instagram' as const }, { ...img, hide: true }])
					expect(JSON.stringify(planShare(t, c, mode, URL_, TEXT))).not.toContain('secret-birth-data');
	});
});
