import { TruncatedReading } from './truncated';
import OpenAI from 'openai';
import type { Prompt } from './prompt';

export type DeepSeekModel = 'deepseek-flash' | 'deepseek-v4-pro';
export const READING_MODEL = 'deepseek-flash';

/** DeepSeek's OpenAI-compatible JSON stream. JSON mode alone doesn't enforce the schema. */
export async function* streamReadingText(
	prompt: Omit<Prompt, 'schema'> & { schema: object },
	apiKey: string,
	signal: AbortSignal,
	model: DeepSeekModel = READING_MODEL
): AsyncIterable<string> {
	const client = new OpenAI({
		apiKey,
		baseURL: 'https://api.deepseek.com',
		timeout: 55_000,
		maxRetries: 0,
		logLevel: 'off'
	});
	const params = {
		model,
		stream: true,
		thinking: { type: 'disabled' },
		max_tokens: 8000,
		response_format: { type: 'json_object' },
		messages: [
			{
				role: 'system',
				content:
					prompt.system +
					'\nReturn only one JSON object matching this JSON schema. Write sections before summary. Use the exact keys and enum values, in every language.\n' +
					JSON.stringify(prompt.schema)
			},
			{ role: 'user', content: prompt.user }
		]
	} satisfies OpenAI.Chat.ChatCompletionCreateParamsStreaming & { thinking: { type: 'disabled' } };
	const stream = await client.chat.completions.create(params, {
		signal: AbortSignal.any([signal, AbortSignal.timeout(55_000)])
	});
	let finished = false;
	for await (const chunk of stream) {
		const choice = chunk.choices[0];
		if (choice?.delta.content) yield choice.delta.content;
		if (choice?.finish_reason === 'length') throw new TruncatedReading('Incomplete reading');
		if (choice?.finish_reason) finished = choice.finish_reason === 'stop';
	}
	if (!finished) throw new Error('Incomplete reading');
}
