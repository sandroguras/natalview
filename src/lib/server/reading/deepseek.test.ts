import { afterEach, describe, expect, it, vi } from 'vitest';
import { streamReadingText } from './deepseek';
import { READING_SCHEMA } from './schema';

const prompt = { system: 'Instructions', user: 'Synthetic', schema: READING_SCHEMA };
const read = () => Array.fromAsync(streamReadingText(prompt, 'fake', new AbortController().signal));
function mockStream(reason: string | null) {
	const events = [
		{ delta: { reasoning_content: 'private' }, finish_reason: null },
		{ delta: { content: '{"sections":' }, finish_reason: null },
		{ delta: { content: '[]}' }, finish_reason: reason }
	];
	const fetch = vi.fn(
		async (_url: string, _options: RequestInit) =>
			new Response(
				events.map((event) => 'data: ' + JSON.stringify({ choices: [event] }) + '\n\n').join('') +
					'data: [DONE]\n\n',
				{
					headers: { 'content-type': 'text/event-stream' }
				}
			)
	);
	vi.stubGlobal('fetch', fetch);
	return fetch;
}
afterEach(() => vi.unstubAllGlobals());
describe('DeepSeek JSON stream', () => {
	it('sends the schema to DeepSeek only and returns just the answer', async () => {
		const fetch = mockStream('stop');
		expect(await read()).toEqual(['{"sections":', '[]}']);
		const [url, init] = fetch.mock.calls[0];
		expect(String(url)).toBe('https://api.deepseek.com/chat/completions');
		expect(JSON.parse(String(init.body))).toMatchObject({
			model: 'deepseek-flash',
			thinking: { type: 'disabled' },
			response_format: { type: 'json_object' },
			messages: [
				{ role: 'system', content: expect.stringContaining(JSON.stringify(READING_SCHEMA)) },
				{ role: 'user', content: prompt.user }
			]
		});
	});
	it.each(['length', 'content_filter', null])('rejects incomplete streams (%s)', async (reason) => {
		mockStream(reason);
		await expect(read()).rejects.toThrow('Incomplete reading');
	});
});
