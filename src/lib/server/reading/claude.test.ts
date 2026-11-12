import { describe, expect, it, vi } from 'vitest';
import type { Prompt } from './prompt';
import { streamReadingText } from './claude';

/** The SDK's client options, as each stream built them. */
const clients = vi.hoisted(() => [] as { maxRetries?: number }[]);
vi.mock('@anthropic-ai/sdk', () => ({
	default: class {
		constructor(opts: { maxRetries?: number }) {
			clients.push(opts);
		}
		messages = {
			stream: () => ({
				async *[Symbol.asyncIterator]() {
					yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'x' } };
				},
				finalMessage: async () => ({ stop_reason: 'end_turn' })
			})
		};
	}
}));

const prompt = { system: 's', user: 'u', schema: {} } as unknown as Prompt;
const drain = async (it: AsyncIterable<string>) => {
	for await (const _ of it);
};

describe('streamReadingText', () => {
	it('retries once by default (the page’s reading) and as often as asked otherwise', async () => {
		clients.length = 0;
		await drain(streamReadingText(prompt, 'k', new AbortController().signal));
		await drain(streamReadingText(prompt, 'k', new AbortController().signal, 0));
		expect(clients.map((c) => c.maxRetries)).toEqual([1, 0]);
	});
});
