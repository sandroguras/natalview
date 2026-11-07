import { describe, expect, it } from 'vitest';
import { networkUrl } from './social';
import {
	DEFAULT_CHOICE,
	REDDIT_SUBMIT,
	X_EMPTY_POST,
	planDesktop,
	planSheet,
	shareMode,
	toggleChoice,
	type ShareChoice
} from './sharePlan';

const URL_ = 'https://example.com/#secret-birth-data';
const TEXT = 'My natal chart';
const img: ShareChoice = { image: true, text: false, hide: false, format: 'tall' };
const both: ShareChoice = { ...img, text: true };
const txt: ShareChoice = { ...img, image: false, text: true };
const insta: ShareChoice = { ...img, format: 'instagram' };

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
});

describe('shareMode', () => {
	it('phones get the system share sheet, everything else the computer buttons', () => {
		expect(shareMode({ fileSheet: true, touch: true })).toBe('sheet');
		expect(shareMode({ fileSheet: true, touch: false })).toBe('desktop');
		expect(shareMode({ fileSheet: false, touch: true })).toBe('desktop');
	});
});

describe('planSheet', () => {
	it('hands the picked picture and, only when ticked, the text', () => {
		expect(planSheet(img)).toEqual({ picture: 'tall', withText: false });
		expect(planSheet(insta)).toEqual({ picture: 'instagram', withText: false });
		expect(planSheet(both)).toEqual({ picture: 'tall', withText: true });
		expect(planSheet(txt)).toEqual({ picture: null, withText: true });
	});
});

describe('planDesktop', () => {
	it('Reddit opens the general new-post page, where any community can be picked', () => {
		expect(REDDIT_SUBMIT).toBe('https://www.reddit.com/submit?type=IMAGE');
		expect(planDesktop('reddit', img, URL_, TEXT)).toEqual({ picture: 'tall', copyText: false, open: REDDIT_SUBMIT, note: 'saved' });
		expect(planDesktop('reddit', both, URL_, TEXT)).toEqual({ picture: 'tall', copyText: true, open: REDDIT_SUBMIT, note: 'savedCopied' });
		expect(planDesktop('reddit', insta, URL_, TEXT)).toMatchObject({ picture: 'instagram' });
	});
	it('Reddit with text only opens a link post filled in', () => {
		expect(planDesktop('reddit', txt, URL_, TEXT)).toEqual({ picture: null, copyText: false, open: networkUrl('reddit', URL_, TEXT), note: null });
	});
	it('X carries the text in its own link, or opens an empty post', () => {
		expect(planDesktop('x', both, URL_, TEXT)).toEqual({ picture: 'tall', copyText: false, open: networkUrl('x', URL_, TEXT), note: 'saved' });
		expect(planDesktop('x', img, URL_, TEXT)).toEqual({ picture: 'tall', copyText: false, open: X_EMPTY_POST, note: 'saved' });
		expect(planDesktop('x', txt, URL_, TEXT)).toEqual({ picture: null, copyText: false, open: networkUrl('x', URL_, TEXT), note: null });
	});
	it('never leaks the chart link when Text is off', () => {
		for (const target of ['reddit', 'x'] as const)
			for (const c of [img, insta, { ...img, hide: true }])
				expect(JSON.stringify(planDesktop(target, c, URL_, TEXT))).not.toContain('secret-birth-data');
		expect(planSheet(img).withText).toBe(false);
	});
});
