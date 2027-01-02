import { TruncatedReading } from './truncated';
import { describe, expect, it, vi } from 'vitest';
import type { Prompt } from './prompt';
import { streamReadingText } from './claude';

const stop = vi.hoisted(() => ({ reason: 'end_turn' }));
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
				finalMessage: async () => ({ stop_reason: stop.reason })
			})
		};
	}
}));

const prompt = { system: 's', user: 'u', schema: {} } as unknown as Prompt;
const drain = async (it: AsyncIterable<string>) => {
	for await (const _ of it);
};

describe('streamReadingText', () => {
	it('distinguishes token limits from refusals', async () => {
		try {
			stop.reason = 'max_tokens';
			await expect(drain(streamReadingText(prompt, 'k', new AbortController().signal))).rejects.toBeInstanceOf(
				TruncatedReading
			);
			stop.reason = 'refusal';
			await expect(drain(streamReadingText(prompt, 'k', new AbortController().signal))).rejects.toThrow(
				'refusal'
			);
		} finally {
			stop.reason = 'end_turn';
		}
	});
	it('retries once by default (the page’s reading) and as often as asked otherwise', async () => {
		clients.length = 0;
		await drain(streamReadingText(prompt, 'k', new AbortController().signal));
		await drain(streamReadingText(prompt, 'k', new AbortController().signal, 0));
		expect(clients.map((c) => c.maxRetries)).toEqual([1, 0]);
	});
});
