import { describe, expect, it } from 'vitest';
import { returnUrl } from './returnUrl';

const ORIGIN = 'https://natalview.com';

describe('returnUrl', () => {
	it('adds the checkout flag before the fragment and keeps the rest', () => {
		expect(returnUrl(ORIGIN, '/ru/?x=1#c=abc', { checkout: 'done' })).toBe('https://natalview.com/ru/?x=1&checkout=done#c=abc');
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
