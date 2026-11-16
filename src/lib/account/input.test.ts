import { describe, expect, it } from 'vitest';
import { isEmail, normalizeCode, normalizeEmail } from './input';

describe('sign-in input', () => {
	it('normalizes an email', () => expect(normalizeEmail(' Anna@Example.COM ')).toBe('anna@example.com'));
	it('checks an email', () => {
		expect(isEmail('a@b')).toBe(false);
		expect(isEmail('a@b.co')).toBe(true);
		expect(isEmail('a b@c.co')).toBe(false);
		expect(isEmail('a@@b.co')).toBe(false);
		expect(isEmail('a@b.')).toBe(false);
	});
	it('keeps the digits of a code, at most 6', () => {
		expect(normalizeCode('123 456')).toBe('123456');
		expect(normalizeCode('12-34-567')).toBe('123456');
	});
	it('reads full-width digits (a Japanese or Chinese keyboard) as digits', () => {
		expect(normalizeCode('１２３ ４５６')).toBe('123456');
	});
});
