import { dataKey } from '$lib/server/crypto/sealed';
import { getDb } from '$lib/server/db/db';
import { MAX_BODY, handlePeople, type PeopleDeps } from '$lib/server/people/handle';
import { isNotConfigured } from '$lib/server/notConfigured';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/** Not prerendered: it answers per signed-in user. hooks.server.ts sets locals.user for this route. */
export const prerender = false;

async function run(method: string, body: string | null, locals: App.Locals) {
	if (!locals.user) return json({ error: 'unauthorized' }, { status: 401 });
	let deps: PeopleDeps;
	try {
		deps = { db: await getDb(), key: dataKey() };
	} catch (e) {
		if (isNotConfigured(e)) return json({ error: 'unavailable' }, { status: 503 });
		throw e;
	}
	const { status, body: out } = await handlePeople(method, body, locals.user, deps);
	return json(out, { status });
}

export const GET: RequestHandler = ({ locals }) => run('GET', null, locals);

export const PUT: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) return json({ error: 'unauthorized' }, { status: 401 });
	// The limit is on the raw body: the header first, so a huge body is never read, then the actual text.
	const declared = Number(request.headers.get('content-length'));
	if (declared > MAX_BODY) return json({ error: 'too large' }, { status: 413 });
	return run('PUT', await request.text(), locals);
};
