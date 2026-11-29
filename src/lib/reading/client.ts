import type { ReadingEvent, ReadingRequest } from './types';

/**
 * How a reading request ended. 'stopped': it began but did not finish (what arrived stays on screen);
 * 'busy': the site's rate limit (Vercel's firewall answers 429); 'unavailable': readings are off or the AI is down.
 */
export type ReadingOutcome = 'done' | 'stopped' | 'busy' | 'unavailable' | 'error' | 'aborted' | YearRefusal;
/** "Your 2027" only: a paid month without a paid session ('unpaid'), or a purchase already used for two charts ('full'). */
export type YearRefusal = 'unpaid' | 'full';

/** Sends the request and hands each line of the reading stream to `onEvent` as it arrives. */
export async function fetchReading(
	req: ReadingRequest,
	onEvent: (e: ReadingEvent) => void,
	signal: AbortSignal,
	fetchImpl: typeof fetch = fetch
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
	if (res.status === 429) return 'busy';
	if (res.status === 503) return 'unavailable';
	if (res.status === 402) return 'unpaid';
	if (res.status === 403) return 'full';
	if (!res.ok || !res.body) return 'error';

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
