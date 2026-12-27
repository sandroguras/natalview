import { readingAccess } from '$lib/server/reading/access';
import { websiteReading } from '$lib/server/reading/chinese';
import { handleReading } from '$lib/server/reading/handle';
import { sampleReadingText } from '$lib/server/reading/sample';
import type { RequestHandler } from './$types';

/** Not prerendered: the part of the site that runs on the server (a Vercel function). */
export const prerender = false;

/** A reading takes up to about a minute to write; the function streams it as it goes. */
export const config = { maxDuration: 60 };

export const POST: RequestHandler = async ({ request }) => {
	const { apiKey, sample, allowed, available } = readingAccess(request.headers);
	if (!available)
		return new Response(null, { status: allowed ? 503 : 403, headers: { 'cache-control': 'private, no-store' } });
	return handleReading(await request.text(), {
		off: false,
		stream: (prompt, signal, req, names) =>
			sample
				? sampleReadingText(signal, 1000, `${prompt.system}\n${prompt.user}`)
				: websiteReading(
						prompt,
						apiKey,
						signal,
						req,
						request.headers.get('x-reading-language'),
						names,
						req.locale === 'zh' ? 'deepseek-v4-pro' : undefined
					),
		signal: request.signal
	});
};
