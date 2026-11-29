import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { streamReadingText } from '$lib/server/reading/claude';
import { handleReading } from '$lib/server/reading/handle';
import { sampleReadingText } from '$lib/server/reading/sample';
import { chartKey, yearAccess } from '$lib/server/year/stripe';
import type { RequestHandler } from './$types';

/** Not prerendered: the one piece of the site that runs on the server (a Vercel function). */
export const prerender = false;

/** A reading takes up to about a minute to write; the function streams it as it goes. */
export const config = { maxDuration: 60 };

export const POST: RequestHandler = async ({ request }) => {
	const apiKey = env.ANTHROPIC_API_KEY ?? '';
	const off = env.READING_OFF === '1';
	// On a local copy without a key, a canned sample plays instead, so the reading view can be seen without Claude.
	const sample = dev && !apiKey;
	return handleReading(await request.text(), {
		off: off || (!apiKey && !sample),
		stream: (prompt, signal) => (sample ? sampleReadingText(signal, 1000, `${prompt.system}\n${prompt.user}`) : streamReadingText(prompt, apiKey, signal)),
		signal: request.signal,
		// "Your 2027": paid months are checked with Stripe. A local copy without a key takes its stand-in session.
		year: env.STRIPE_SECRET_KEY
			? (req) => yearAccess(env.STRIPE_SECRET_KEY!, req.session, chartKey(req.chart, env.STRIPE_SECRET_KEY!))
			: dev
				? async (req) => (req.session === 'dev_paid' ? 'ok' : 'unpaid')
				: undefined
	});
};
