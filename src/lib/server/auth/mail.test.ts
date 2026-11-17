import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Each test picks dev or production and its own environment. fetch is always stubbed: tests never reach Resend.
const state = vi.hoisted(() => ({ dev: false, env: {} as Record<string, string | undefined> }));

vi.mock('$app/environment', () => ({
	get dev() {
		return state.dev;
	},
	building: false,
	browser: false,
	version: 'test'
}));

vi.mock('$env/dynamic/private', () => ({
	get env() {
		return state.env;
	}
}));

vi.mock('$app/server', async () => {
	// SvelteKit doesn't publish types for this entry; it is where $app/server's getRequestEvent comes from.
	const kit = (await import('@sveltejs/kit/internal/server' as string)) as typeof import('$app/server');
	return { getRequestEvent: kit.getRequestEvent };
});

import { MailNotConfiguredError, assertMailConfigured, requestLocale, sendCode } from './mail';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
	state.dev = false;
	state.env = {};
	fetchMock.mockReset();
	vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('sendCode', () => {
	it('outside dev without RESEND_API_KEY throws MailNotConfiguredError and sends nothing', async () => {
		await expect(sendCode('a@example.com', '123456', 'en')).rejects.toBeInstanceOf(MailNotConfiguredError);
		expect(() => assertMailConfigured()).toThrow(MailNotConfiguredError);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('in dev without RESEND_API_KEY prints the code instead of sending it', async () => {
		state.dev = true;
		const info = vi.spyOn(console, 'info').mockImplementation(() => {});
		await sendCode('a@example.com', '123456', 'en');
		expect(info).toHaveBeenCalledWith('[dev mail]', 'a@example.com', '123456');
		expect(() => assertMailConfigured()).not.toThrow();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('with RESEND_API_KEY posts the mail in the given language to Resend', async () => {
		state.env = { RESEND_API_KEY: 're_test' };
		fetchMock.mockResolvedValue(new Response('{"id":"x"}', { status: 200 }));
		await sendCode('a@example.com', '123456', 'de');
		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [url, init] = fetchMock.mock.calls[0];
		expect(url).toBe('https://api.resend.com/emails');
		expect(init?.method).toBe('POST');
		expect(new Headers(init?.headers).get('authorization')).toBe('Bearer re_test');
		const body = JSON.parse(String(init?.body));
		expect(body.from).toBe('NatalView <hello@natalview.com>');
		expect(body.to).toEqual(['a@example.com']);
		expect(body.subject).toMatch(/^123456 /);
		expect(body.subject).not.toBe('123456 is your NatalView code');
		expect(body.text).toContain('123456');
		expect(body.html).toContain('123456');
	});

	it('uses MAIL_FROM when set', async () => {
		state.env = { RESEND_API_KEY: 're_test', MAIL_FROM: 'Test <test@example.com>' };
		fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
		await sendCode('a@example.com', '123456', 'en');
		expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body)).from).toBe('Test <test@example.com>');
	});

	it('a refused send throws an error that names neither the address nor the code', async () => {
		state.env = { RESEND_API_KEY: 're_test' };
		fetchMock.mockResolvedValue(new Response('{"message":"a@example.com is not allowed"}', { status: 422 }));
		const error = await sendCode('a@example.com', '123456', 'en').catch((e: unknown) => e);
		expect(error).toBeInstanceOf(Error);
		expect(String((error as Error).message)).not.toMatch(/a@example\.com|123456/);
	});
});

describe('requestLocale', () => {
	it('is English outside a request', () => {
		expect(requestLocale()).toBe('en');
	});
});
