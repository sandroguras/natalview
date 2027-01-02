import { TruncatedReading } from './truncated';
import Anthropic from '@anthropic-ai/sdk';
import type { Prompt } from './prompt';

export const READING_MODEL = 'claude-haiku-5-5';

/**
 * The reading as it is written: text chunks of one JSON object (the schema). Thinking is left to low effort: a reading
 * is writing, not reasoning. Throws on any API failure (spent credit, spend limit, overload, refusal). `retries`: how
 * often the SDK tries again after a failed call; the page's reading keeps one.
 */
export async function* streamReadingText(
	prompt: Omit<Prompt, 'schema'> & { schema: Record<string, unknown> },
	apiKey: string,
	signal: AbortSignal,
	retries = 1
): AsyncIterable<string> {
	const client = new Anthropic({ apiKey, maxRetries: retries, timeout: 55_000 });
	const stream = client.messages.stream(
		{
			model: READING_MODEL,
			max_tokens: 8000,
			system: prompt.system,
			messages: [{ role: 'user', content: prompt.user }],
			output_config: { effort: 'low', format: { type: 'json_schema', schema: prompt.schema } }
		},
		{ signal }
	);
	for await (const event of stream) {
		if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') yield event.delta.text;
	}
	const final = await stream.finalMessage();
	// A refusal or a cut-off answer is not a reading: let the endpoint report it as stopped.
	if (final.stop_reason === 'max_tokens') throw new TruncatedReading('Incomplete reading');
	if (final.stop_reason === 'refusal') throw new Error(`reading stopped: ${final.stop_reason}`);
}
