import { describe, expect, it } from 'vitest';
import { networkUrl } from './social';
import {
	DEFAULT_CHOICE,
	REDDIT_IMAGE_POST,
	SHARE_TARGETS,
	planShare,
	toggleChoice,
	type ShareEnv
} from './sharePlan';

const URL_ = 'https://example.com/#secret-birth-data';
const TEXT = 'My natal chart';
const phone: ShareEnv = { fileSheet: true, touch: true };
const computer: ShareEnv = { fileSheet: false, touch: false };
const computerSheet: ShareEnv = { fileSheet: true, touch: false };
const img = { image: true, text: false, hide: false };
const both = { image: true, text: true, hide: false };
const txt = { image: false, text: true, hide: false };

describe('choice', () => {
	it('defaults to image only', () => {
		expect(DEFAULT_CHOICE).toEqual({ image: true, text: false, hide: false });
	});
	it('toggleChoice never leaves both off and unticking image clears hide', () => {
		expect(toggleChoice(img, 'image')).toEqual(img);
		expect(toggleChoice(txt, 'text')).toEqual(txt);
		expect(toggleChoice(img, 'text')).toEqual(both);
		expect(toggleChoice({ image: true, text: true, hide: true }, 'image')).toEqual({ image: false, text: true, hide: false });
	});
	it('menu order', () => {
		expect(SHARE_TARGETS).toEqual(['reddit', 'instagram', 'telegram', 'whatsapp', 'x', 'threads', 'facebook', 'other']);
	});
});

describe('planShare', () => {
	it('text only', () => {
		expect(planShare('reddit', txt, computer, URL_, TEXT)).toEqual({ kind: 'compose', url: networkUrl('reddit', URL_, TEXT) });
		expect(planShare('instagram', txt, phone, URL_, TEXT)).toEqual({ kind: 'disabled', reason: 'instagramNeedsImage' });
		expect(planShare('other', txt, computer, URL_, TEXT)).toEqual({ kind: 'sheet', picture: null, withText: true });
	});
	it('phone image goes to the sheet', () => {
		expect(planShare('instagram', img, phone, URL_, TEXT)).toEqual({ kind: 'sheet', picture: 'instagram', withText: false });
		expect(planShare('reddit', img, phone, URL_, TEXT)).toEqual({ kind: 'sheet', picture: 'tall', withText: false });
		expect(planShare('reddit', both, phone, URL_, TEXT)).toEqual({ kind: 'sheet', picture: 'tall', withText: true });
	});
	it('computer downloads', () => {
		expect(planShare('reddit', img, computer, URL_, TEXT)).toEqual({
			kind: 'download', picture: 'tall', copyText: false, open: REDDIT_IMAGE_POST, note: 'saved'
		});
		expect(planShare('telegram', img, computer, URL_, TEXT)).toMatchObject({ open: null, note: 'saved' });
		expect(planShare('x', both, computer, URL_, TEXT)).toMatchObject({
			open: networkUrl('x', URL_, TEXT), copyText: true, note: 'savedCopied'
		});
		expect(planShare('x', img, computer, URL_, TEXT)).toMatchObject({ open: 'https://x.com/intent/post' });
		expect(planShare('instagram', both, computer, URL_, TEXT)).toMatchObject({
			picture: 'instagram', open: null, note: 'instagramDesktop'
		});
	});
	it('other on computer', () => {
		expect(planShare('other', img, computerSheet, URL_, TEXT)).toEqual({ kind: 'sheet', picture: 'tall', withText: false });
		expect(planShare('other', img, computer, URL_, TEXT)).toEqual({ kind: 'disabled', reason: 'noSheet' });
	});
	it('never leaks the chart url when text is off', () => {
		for (const target of SHARE_TARGETS)
			for (const env of [phone, computer, computerSheet])
				expect(JSON.stringify(planShare(target, img, env, URL_, TEXT))).not.toContain('secret-birth-data');
	});
});
