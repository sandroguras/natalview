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
	it('downloads the picture and opens a page where it can be dropped into a post', () => {
		expect(planShare('reddit', img, 'desktop', URL_, TEXT)).toEqual({ kind: 'download', picture: 'tall', copyText: false, open: REDDIT_SUBMIT, note: 'savedDrop' });
		expect(REDDIT_SUBMIT).toBe('https://www.reddit.com/submit?type=IMAGE');
		for (const t of ['telegram', 'whatsapp', 'facebook', 'instagram', 'x', 'threads'] as const)
			expect(planShare(t, img, 'desktop', URL_, TEXT)).toMatchObject({ kind: 'download', open: DESKTOP_PAGES[t], note: 'savedDrop' });
		expect(planShare('instagram', img, 'desktop', URL_, TEXT)).toMatchObject({ picture: 'instagram' });
	});
	it('with the text ticked, X and Threads carry it in their link; the others get it copied', () => {
		expect(planShare('x', both, 'desktop', URL_, TEXT)).toMatchObject({ open: networkUrl('x', URL_, TEXT), copyText: false, note: 'savedDrop' });
		expect(planShare('threads', both, 'desktop', URL_, TEXT)).toMatchObject({ open: networkUrl('threads', URL_, TEXT), copyText: false });
		expect(planShare('telegram', both, 'desktop', URL_, TEXT)).toMatchObject({ open: DESKTOP_PAGES.telegram, copyText: true, note: 'savedCopied' });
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
