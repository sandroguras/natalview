import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { planOf } from '$lib/server/billing/plan';
import { giveBack, takeReading } from '$lib/server/billing/usage';
import { getDb } from '$lib/server/db/db';
import { streamReadingText } from '$lib/server/reading/claude';
import { handleReading } from '$lib/server/reading/handle';
import { sampleReadingText } from '$lib/server/reading/sample';
import type { RequestHandler } from './$types';

/** Not prerendered: the one piece of the site that runs on the server (a Vercel function). */
export const prerender = false;

/** A reading takes up to about a minute to write; the function streams it as it goes. */
export const config = { maxDuration: 60 };

export const POST: RequestHandler = async ({ request, locals }) => {
	const apiKey = env.ANTHROPIC_API_KEY ?? '';
	const off = env.READING_OFF === '1';
	// On a local copy without a key, a canned sample plays instead, so the reading view can be seen without Claude.
	const sample = dev && !apiKey;
	const user = locals.user;
	// No account: the 401 comes first, so nothing is read from the database for it.
	const db = user ? await getDb() : null;
	const access = user && db ? { userId: user.id, plan: (await planOf(db, user.id)).active } : null;
	return handleReading(await request.text(), {
		off: off || (!apiKey && !sample),
		stream: (prompt, signal) => (sample ? sampleReadingText(signal, 1000, `${prompt.system}\n${prompt.user}`) : streamReadingText(prompt, apiKey, signal)),
		signal: request.signal,
		access,
		usage: {
			take: (limit) => (user && db ? takeReading(db, user.id, limit) : Promise.resolve(false)),
			giveBack: () => (user && db ? giveBack(db, user.id) : Promise.resolve())
		}
	});
};
