import { describe, expect, it } from 'vitest';
import { DEV_ORIGINS, isTrustedOrigin } from './origins';

const PROD = ['https://natalview.com'];
const DEV = ['https://natalview.com', DEV_ORIGINS];

describe('isTrustedOrigin', () => {
	it('takes an origin on the list exactly', () => {
		expect(isTrustedOrigin(PROD, 'https://natalview.com')).toBe(true);
		expect(isTrustedOrigin(PROD, 'https://natalview.com.evil.io')).toBe(false);
		expect(isTrustedOrigin(PROD, 'http://natalview.com')).toBe(false);
	});
	it('without the dev pattern refuses every localhost', () => {
		for (const o of ['http://localhost:5173', 'http://localhost:5197']) expect(isTrustedOrigin(PROD, o), o).toBe(false);
	});
	it('with the dev pattern takes the dev server on any port of localhost', () => {
		for (const o of ['http://localhost:5173', 'http://localhost:5197', 'http://localhost:4173']) expect(isTrustedOrigin(DEV, o), o).toBe(true);
	});
	it('with the dev pattern still refuses anything that is not plain http on localhost with a port', () => {
		for (const o of ['http://localhost', 'https://localhost:5197', 'http://localhost.evil.com:5173', 'http://evil.com:5197', 'http://127.0.0.1:5197', 'http://localhost:5197/x', 'http://localhost:5197.evil.com']) {
			expect(isTrustedOrigin(DEV, o), o).toBe(false);
		}
	});
});
