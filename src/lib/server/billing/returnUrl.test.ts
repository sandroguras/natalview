import { describe, expect, it } from 'vitest';
import { returnUrl } from './returnUrl';

const ORIGIN = 'https://natalview.com';

describe('returnUrl', () => {
	it('adds the checkout flag and keeps the query', () => {
		expect(returnUrl(ORIGIN, '/ru/?x=1', { checkout: 'done' })).toBe('https://natalview.com/ru/?x=1&checkout=done');
	});
	// The # part holds birth data: it stays in the browser, so a returnTo carrying one is not taken at all.
	for (const withHash of ['/ru/?x=1#c=abc', '/#', '/a#b', '/?q=%23ok#x']) {
		it(`refuses a returnTo with a # part: ${withHash}`, () => {
			expect(returnUrl(ORIGIN, withHash, { checkout: 'done' })).toBeNull();
		});
	}
	it('takes an encoded %23 in the query, which is not a # part', () => {
		expect(returnUrl(ORIGIN, '/?q=%23ok', { portal: 'back' })).toBe('https://natalview.com/?q=%23ok&portal=back');
	});
	it('adds the portal flag and the cancel flag', () => {
		expect(returnUrl(ORIGIN, '/vedic/', { portal: 'back' })).toBe('https://natalview.com/vedic/?portal=back');
		expect(returnUrl(ORIGIN, '/', { checkout: 'cancel' })).toBe('https://natalview.com/?checkout=cancel');
	});
	it('keeps a preview origin', () => {
		expect(returnUrl('https://x.vercel.app', '/a', { checkout: 'done' })).toBe('https://x.vercel.app/a?checkout=done');
	});
	for (const bad of ['//evil.com/', 'https://evil.com/', '/\\evil', '/a\\b', 'a/b', '', '/' + 'x'.repeat(2000), 5, null, undefined, {}]) {
		it(`refuses ${typeof bad === 'string' ? JSON.stringify(bad.slice(0, 20)) : String(bad)}`, () => {
			expect(returnUrl(ORIGIN, bad, { checkout: 'done' })).toBeNull();
		});
	}
	it('accepts a path of exactly 2000 characters', () => {
		expect(returnUrl(ORIGIN, '/' + 'x'.repeat(1999), { checkout: 'done' })).not.toBeNull();
	});
});
