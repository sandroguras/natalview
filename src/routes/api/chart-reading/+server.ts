import { env } from '$env/dynamic/private';
import { handleChartReading } from '$lib/server/chartApi/reading';
import { streamReadingText } from '$lib/server/reading/claude';
import type { RequestHandler } from './$types';

/** Not prerendered: a Vercel function that only the Telegram bot calls, with a key. */
export const prerender = false;

/** A reading takes up to about a minute to write. */
export const config = { maxDuration: 60 };

export const POST: RequestHandler = async ({ request }) => {
	const apiKey = env.ANTHROPIC_API_KEY ?? '';
	return handleChartReading(await request.text(), request.headers.get('authorization'), {
		key: env.CHART_API_KEY ?? '',
		off: env.READING_OFF === '1' || !apiKey,
		stream: (prompt, signal) => streamReadingText(prompt, apiKey, signal)
	});
};
