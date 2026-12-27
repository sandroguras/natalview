import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../../../routes/api/reading-access/+server';
import { POST } from '../../../routes/api/reading/+server';

const env = vi.hoisted(() => ({ VERCEL: '1', DEEPSEEK_API_KEY: 'synthetic', READING_OFF: '' }));
vi.mock('$env/dynamic/private', () => ({ env }));
vi.mock('$app/environment', () => ({ dev: false }));
const event = (country?: string) => ({
	request: new Request('https://natalview.com/api/reading', {
		method: 'POST',
		headers: country ? { 'x-vercel-ip-country': country } : {},
		body: '{"mode":"question","locale":"en"}'
	})
});
const available = async (country?: string) => {
	const response = await GET(event(country) as Parameters<typeof GET>[0]);
	expect(response.headers.get('cache-control')).toContain('no-store');
	return response.json();
};
beforeEach(() => {
	env.VERCEL = '1';
	env.READING_OFF = '';
	env.DEEPSEEK_API_KEY = 'synthetic';
});

describe('production reading access', () => {
	it('shows the UI for supported locations, including Chinese-language readers abroad', async () => {
		expect(await available('TW')).toBe(true);
		expect(await available('US')).toBe(true);
	});
	it.each(['CN', 'HK', 'MO', 'RU', undefined])(
		'blocks %s before reading the body, even after an allowed lookup',
		async (country) => {
			expect(await available('US')).toBe(true);
			expect(await available(country)).toBe(false);
			const blocked = event(country);
			blocked.request.headers.set('x-reading-language', 'yue');
			const response = await POST(blocked as Parameters<typeof POST>[0]);
			expect(response.status).toBe(403);
			expect(blocked.request.bodyUsed).toBe(false);
		}
	);
	it('ignores spoofed geo headers outside Vercel', async () => {
		env.VERCEL = '';
		expect(await available('US')).toBe(false);
	});
	it('fails closed without DeepSeek credentials or when switched off', async () => {
		env.DEEPSEEK_API_KEY = '';
		expect(await available('US')).toBe(false);
		env.DEEPSEEK_API_KEY = 'synthetic';
		env.READING_OFF = '1';
		expect(await available('US')).toBe(false);
		expect((await POST(event('US') as Parameters<typeof POST>[0])).status).toBe(503);
	});
});
