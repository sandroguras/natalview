import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../../../routes/api/reading-access/+server';
import { POST } from '../../../routes/api/reading/+server';

import { knownTime } from './vedicFixture';
import { streamReadingText as claude } from './claude';
import { streamReadingText as deepseek } from './deepseek';
vi.mock('./claude', () => ({ streamReadingText: vi.fn() }));
vi.mock('./deepseek', () => ({ streamReadingText: vi.fn() }));
const env = vi.hoisted(() => ({
	VERCEL: '1',
	ANTHROPIC_API_KEY: 'synthetic-claude',
	DEEPSEEK_API_KEY: 'synthetic',
	READING_OFF: ''
}));
vi.mock('$env/dynamic/private', () => ({ env }));
vi.mock('$app/environment', () => ({ dev: false }));
const event = (country?: string) => ({
	request: new Request('https://natalview.com/api/reading', {
		method: 'POST',
		headers: country ? { 'x-vercel-ip-country': country } : {},
		body: JSON.stringify(knownTime())
	})
});
const available = async (country?: string) => {
	const response = await GET(event(country) as Parameters<typeof GET>[0]);
	expect(response.headers.get('cache-control')).toContain('no-store');
	return response.json();
};
beforeEach(() => {
	vi.clearAllMocks();
	env.ANTHROPIC_API_KEY = 'synthetic-claude';
	env.VERCEL = '1';
	env.READING_OFF = '';
	env.DEEPSEEK_API_KEY = 'synthetic';
});

describe('production reading access', () => {
	it.each([
		['TW', 'claude'],
		['US', 'claude'],
		['CN', 'deepseek'],
		['IR', 'deepseek']
	])('discloses and calls only the regional provider in %s', async (country, provider) => {
		expect(await available(country)).toBe(provider);
		const input = event(country);
		input.request.headers.set('x-reading-provider', provider);
		input.request.headers.set('x-reading-language', 'yue');
		const selected = provider === 'claude' ? claude : deepseek;
		vi.mocked(selected).mockImplementation(async function* () {
			yield '{}';
		});
		const response = await POST(input as Parameters<typeof POST>[0]);
		expect(response.status).toBe(200);
		await response.text();
		expect(selected).toHaveBeenCalledOnce();
		expect(vi.mocked(selected).mock.calls[0][1]).toBe(provider === 'claude' ? 'synthetic-claude' : 'synthetic');
		expect(provider === 'claude' ? deepseek : claude).not.toHaveBeenCalled();
	});
	it.each(['XX', undefined])('blocks unknown %s before reading the body', async (country) => {
		expect(await available(country)).toBeNull();
		const input = event(country);
		expect((await POST(input as Parameters<typeof POST>[0])).status).toBe(403);
		expect(input.request.bodyUsed).toBe(false);
	});
	it.each([
		['US', 'deepseek'],
		['CN', 'claude'],
		['US', '']
	])('rejects a stale or missing disclosure in %s', async (country, shown) => {
		const input = event(country);
		if (shown) input.request.headers.set('x-reading-provider', shown);
		expect((await POST(input as Parameters<typeof POST>[0])).status).toBe(409);
		expect(input.request.bodyUsed).toBe(false);
	});
	it('ignores spoofed geo headers outside Vercel', async () => {
		env.VERCEL = '';
		expect(await available('US')).toBeNull();
		expect(await available('CN')).toBeNull();
	});
	it('never changes vendors for missing credentials or a kill switch', async () => {
		env.DEEPSEEK_API_KEY = '';
		expect(await available('CN')).toBeNull();
		expect(await available('US')).toBe('claude');
		env.DEEPSEEK_API_KEY = 'synthetic';
		env.ANTHROPIC_API_KEY = '';
		expect(await available('US')).toBeNull();
		expect(await available('CN')).toBe('deepseek');
		env.ANTHROPIC_API_KEY = 'synthetic-claude';
		env.READING_OFF = '1';
		for (const country of ['US', 'IR']) {
			expect(await available(country)).toBeNull();
			expect((await POST(event(country) as Parameters<typeof POST>[0])).status).toBe(503);
		}
	});
});
