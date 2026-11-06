import { afterEach, describe, expect, it, vi } from 'vitest';
import { FADE_FLAG, FADE_OUT_MS, fadeOutThen } from './pageFade';

const env = () => {
	const classes = new Set<string>();
	const store = new Map<string, string>();
	return {
		classes,
		store,
		root: { classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) } },
		storage: { setItem: (k: string, v: string) => void store.set(k, v) }
	};
};

describe('fadeOutThen', () => {
	afterEach(() => vi.useRealTimers());

	it('fades the page out, marks the next page to fade in, then navigates', () => {
		vi.useFakeTimers();
		const e = env();
		const go = vi.fn();
		fadeOutThen(go, { reduced: false, crossDocument: false, root: e.root, storage: e.storage });
		expect(e.classes.has('fade-out')).toBe(true);
		expect(e.store.get(FADE_FLAG)).toBe('1');
		expect(go).not.toHaveBeenCalled();
		vi.advanceTimersByTime(FADE_OUT_MS);
		expect(go).toHaveBeenCalledTimes(1);
	});

	it('with the browser’s own page transition: marks the next page and goes at once, no fade-out', () => {
		const e = env();
		const go = vi.fn();
		fadeOutThen(go, { reduced: false, crossDocument: true, root: e.root, storage: e.storage });
		expect(go).toHaveBeenCalledTimes(1);
		expect(e.store.get(FADE_FLAG)).toBe('1');
		expect(e.classes.size).toBe(0);
	});

	it('goes at once, without any fade, when reduced motion is on', () => {
		const e = env();
		const go = vi.fn();
		fadeOutThen(go, { reduced: true, crossDocument: true, root: e.root, storage: e.storage });
		expect(go).toHaveBeenCalledTimes(1);
		expect(e.classes.size).toBe(0);
		expect(e.store.size).toBe(0);
	});

	it('still navigates when storage is blocked', () => {
		vi.useFakeTimers();
		const e = env();
		const go = vi.fn();
		fadeOutThen(go, { reduced: false, crossDocument: false, root: e.root, storage: { setItem: () => { throw new Error('blocked'); } } });
		vi.advanceTimersByTime(FADE_OUT_MS);
		expect(go).toHaveBeenCalledTimes(1);
	});
});
