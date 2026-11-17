import type { ReadingEvent, ReadingRequest } from './types';

/**
 * How a reading request ended. 'stopped': it began but did not finish (what arrived stays on screen);
 * 'busy': the site's rate limit (Vercel's firewall answers 429); 'unavailable': readings are off or the AI is down.
 * The account's answers, not failures: 'sign_in' (signed out), 'plan' (this reading is part of the plan), 'limit'
 * (the day's readings are used up).
 */
export type ReadingOutcome = 'done' | 'stopped' | 'busy' | 'unavailable' | 'error' | 'aborted' | 'sign_in' | 'plan' | 'limit';

/** What the answer says about the reading: short or full (from its header), and whether a day's limit was the plan's. */
export interface ReadingAnswer {
	short: boolean;
	plan: boolean | null;
}

/** Sends the request and hands each line of the reading stream to `onEvent` as it arrives. */
export async function fetchReading(
	req: ReadingRequest,
	onEvent: (e: ReadingEvent) => void,
	signal: AbortSignal,
	fetchImpl: typeof fetch = fetch,
	onAnswer?: (a: ReadingAnswer) => void
): Promise<ReadingOutcome> {
	let res: Response;
	try {
		res = await fetchImpl('/api/reading', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(req),
			signal
		});
	} catch {
		return signal.aborted ? 'aborted' : 'error';
	}
	if (res.status === 401) return 'sign_in';
	if (res.status === 402) return 'plan';
	if (res.status === 429) {
		// Our own day's limit says so in JSON; Vercel's firewall answers 429 with something else (busy).
		const body = await res.json().catch(() => null);
		if (body?.error !== 'limit') return 'busy';
		onAnswer?.({ short: false, plan: typeof body.plan === 'boolean' ? body.plan : null });
		return 'limit';
	}
	if (res.status === 503) return 'unavailable';
	if (!res.ok || !res.body) return 'error';

	onAnswer?.({ short: res.headers.get('x-natal-reading') === 'short', plan: null });
	const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
	let rest = '';
	let ended: ReadingOutcome | null = null;
	try {
		while (!ended) {
			const { done, value } = await reader.read();
			if (done) break;
			rest += value;
			const lines = rest.split('\n');
			rest = lines.pop() ?? '';
			for (const l of lines) {
				if (!l.trim()) continue;
				const e = JSON.parse(l) as ReadingEvent;
				onEvent(e);
				if (signal.aborted) return 'aborted';
				if (e.t === 'end') ended = 'done';
				else if (e.t === 'error') ended = 'stopped';
			}
		}
	} catch {
		return signal.aborted ? 'aborted' : 'stopped';
	} finally {
		reader.releaseLock();
	}
	return ended ?? (signal.aborted ? 'aborted' : 'stopped');
}
