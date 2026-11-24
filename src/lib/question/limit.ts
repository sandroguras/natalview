// The free questions a visitor has left: 3 in 24 hours, counted from each answer, as the Telegram bot counts them.
// Kept in this browser only, as the times of the answers (never a question or an answer); the site's firewall limit
// on the reading endpoint is what holds against abuse, not this.

export const FREE_QUESTIONS = 3;
export const QUESTION_WINDOW_MS = 24 * 60 * 60 * 1000;
export const QUESTIONS_KEY = 'natalview-questions';

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

/** The answers' times still inside the window, oldest first; anything that isn't a time in the window is dropped. */
export function recent(times: unknown, now: number): number[] {
	if (!Array.isArray(times)) return [];
	return times
		.filter((t): t is number => typeof t === 'number' && Number.isFinite(t) && t <= now && now - t < QUESTION_WINDOW_MS)
		.sort((a, b) => a - b);
}

/** How many free questions are left now. */
export const questionsLeft = (times: number[], now: number) => Math.max(0, FREE_QUESTIONS - recent(times, now).length);

/** When the next free question comes back (the oldest answer leaves the window), or null when one is free now. */
export function nextFreeAt(times: number[], now: number): number | null {
	const r = recent(times, now);
	return r.length < FREE_QUESTIONS ? null : r[r.length - FREE_QUESTIONS] + QUESTION_WINDOW_MS;
}

/** The stored times; none when there are none, the data is not ours, or storage is blocked. */
export function readTimes(storage: Storage | null, now: number): number[] {
	try {
		const raw = storage?.getItem(QUESTIONS_KEY);
		return raw ? recent(JSON.parse(raw), now) : [];
	} catch {
		return [];
	}
}

/** Stores the times still in the window; false when the browser didn't allow it. */
export function writeTimes(storage: Storage | null, times: number[], now: number): boolean {
	try {
		if (!storage) return false;
		storage.setItem(QUESTIONS_KEY, JSON.stringify(recent(times, now)));
		return true;
	} catch {
		return false;
	}
}
