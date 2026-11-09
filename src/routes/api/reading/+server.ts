import { env } from '$env/dynamic/private';
import { streamReadingText } from '$lib/server/reading/claude';
import { handleReading } from '$lib/server/reading/handle';
import type { RequestHandler } from './$types';

/** Not prerendered: the one piece of the site that runs on the server (a Vercel function). */
export const prerender = false;

/** A reading takes up to about a minute to write; the function streams it as it goes. */
export const config = { maxDuration: 60 };

export const POST: RequestHandler = async ({ request }) => {
	const apiKey = env.ANTHROPIC_API_KEY ?? '';
	return handleReading(await request.text(), {
		off: env.READING_OFF === '1' || !apiKey,
		stream: (prompt, signal) => streamReadingText(prompt, apiKey, signal),
		signal: request.signal
	});
};
