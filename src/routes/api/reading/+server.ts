import { readingAccess } from '$lib/server/reading/access';
import { websiteReading } from '$lib/server/reading/chinese';
import { handleReading } from '$lib/server/reading/handle';
import { sampleReadingText } from '$lib/server/reading/sample';
import type { RequestHandler } from './$types';

/** Not prerendered: the part of the site that runs on the server (a Vercel function). */
export const prerender = false;

/** A reading takes up to about a minute to write; Chinese output is checked before sending. */
export const config = { maxDuration: 60 };

export const POST: RequestHandler = async ({ request }) => {
	const { apiKey, sample, provider, available } = readingAccess(request.headers);
	if (!provider || !available)
		return new Response(null, { status: provider ? 503 : 403, headers: { 'cache-control': 'private, no-store' } });
	// Never send a chart to a different provider from the one disclosed before submission.
	if (request.headers.get('x-reading-provider') !== provider)
		return new Response(null, { status: 409, headers: { 'cache-control': 'private, no-store' } });
	return handleReading(await request.text(), {
		off: false,
		stream: (prompt, signal, req, names, language) =>
			sample
				? sampleReadingText(signal, 1000, `${prompt.system}\n${prompt.user}`)
				: websiteReading(
						provider,
						prompt,
						apiKey,
						signal,
						req,
						language ?? request.headers.get('x-reading-language'),
						names
					),
		signal: request.signal
	});
};
