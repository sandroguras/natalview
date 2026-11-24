import { describe, expect, it } from 'vitest';
import { FREE_QUESTIONS, QUESTION_WINDOW_MS, QUESTIONS_KEY, nextFreeAt, questionsLeft, readTimes, recent, writeTimes } from './limit';

const H = 60 * 60 * 1000;
const now = 1_800_000_000_000;

/** A Map-backed storage; `broken` throws on every call, as blocked site data does. */
function store(broken = false) {
	const m = new Map<string, string>();
	return {
		m,
		getItem: (k: string) => {
			if (broken) throw new Error('blocked');
			return m.get(k) ?? null;
		},
		setItem: (k: string, v: string) => {
			if (broken) throw new Error('blocked');
			m.set(k, v);
		}
	};
}

describe('the free questions', () => {
	it('are 3 in 24 hours, each coming back 24 hours after its answer', () => {
		expect(FREE_QUESTIONS).toBe(3);
		expect(QUESTION_WINDOW_MS).toBe(24 * H);
		expect(questionsLeft([], now)).toBe(3);
		expect(questionsLeft([now - 2 * H, now - H], now)).toBe(1);
		expect(questionsLeft([now - 3 * H, now - 2 * H, now - H], now)).toBe(0);
		// The oldest answer is just over a day old: one is free again.
		expect(questionsLeft([now - 24 * H - 1, now - 2 * H, now - H], now)).toBe(1);
	});

	it('says when the next one comes back', () => {
		expect(nextFreeAt([now - H], now)).toBeNull();
		expect(nextFreeAt([now - 5 * H, now - 3 * H, now - H], now)).toBe(now - 5 * H + 24 * H);
	});

	it('ignore anything that is not a time in the window', () => {
		expect(recent(['x', null, NaN, now + H, now - 25 * H, now - H], now)).toEqual([now - H]);
		expect(recent('nope', now)).toEqual([]);
	});

	it('keep only the times, in this browser, and survive blocked storage', () => {
		const s = store();
		expect(writeTimes(s, [now - 30 * H, now - H], now)).toBe(true);
		expect(JSON.parse(s.m.get(QUESTIONS_KEY)!)).toEqual([now - H]);
		expect(readTimes(s, now)).toEqual([now - H]);
		s.m.set(QUESTIONS_KEY, '{broken');
		expect(readTimes(s, now)).toEqual([]);
		expect(readTimes(store(true), now)).toEqual([]);
		expect(writeTimes(store(true), [now], now)).toBe(false);
		expect(readTimes(null, now)).toEqual([]);
	});
});
