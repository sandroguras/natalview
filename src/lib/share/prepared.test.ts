import { describe, expect, it, vi } from 'vitest';
import { PreparedPictures } from './prepared';
import type { Format as Picture } from './sharePlan';

type Set = Record<Picture, File>;
const set = (tag: string): Set => ({
	tall: new File([tag], `${tag}-tall.jpg`, { type: 'image/jpeg' }),
	instagram: new File([tag], `${tag}-instagram.jpg`, { type: 'image/jpeg' })
});
/** A build whose promise the test settles by hand. */
function deferred() {
	let resolve!: (s: Set) => void;
	let reject!: (e: unknown) => void;
	const promise = new Promise<Set>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject, build: () => promise };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('PreparedPictures', () => {
	it('keeps the pictures for each flag apart, whatever order the builds finish in', async () => {
		const p = new PreparedPictures();
		const shown = deferred();
		const hidden = deferred();
		const seen: boolean[] = [];
		p.request(false, (h) => (seen.push(h), shown.promise));
		p.request(true, (h) => (seen.push(h), hidden.promise));
		expect(seen).toEqual([false, true]);
		expect(p.get(false)).toBeNull();
		expect(p.get(true)).toBeNull();

		const visible = set('visible');
		const blank = set('blank');
		hidden.resolve(blank);
		await flush();
		expect(p.get(true)).toBe(blank);
		expect(p.get(false)).toBeNull();

		shown.resolve(visible);
		await flush();
		expect(p.get(true)).toBe(blank);
		expect(p.get(false)).toBe(visible);
	});

	it('ignores a build that finishes after a newer request for the same flag', async () => {
		const p = new PreparedPictures();
		const old = deferred();
		const fresh = deferred();
		p.request(true, old.build);
		p.request(true, fresh.build);

		fresh.resolve(set('fresh'));
		await flush();
		old.resolve(set('old'));
		await flush();
		expect(p.get(true)?.tall.name).toBe('fresh-tall.jpg');
		expect(p.get(false)).toBeNull();
	});

	it('returns nothing for a flag while its newest build is still running', async () => {
		const p = new PreparedPictures();
		const first = deferred();
		const second = deferred();
		p.request(false, first.build);
		first.resolve(set('first'));
		await flush();
		expect(p.get(false)?.tall.name).toBe('first-tall.jpg');

		p.request(false, second.build);
		expect(p.get(false)).toBeNull();
		second.resolve(set('second'));
		await flush();
		expect(p.get(false)?.tall.name).toBe('second-tall.jpg');
	});

	it('reports pending, failed and ready, and calls onchange when a build settles', async () => {
		const onchange = vi.fn();
		const p = new PreparedPictures(onchange);
		const ok = deferred();
		const bad = deferred();
		expect(p.has(false)).toBe(false);
		p.request(false, ok.build);
		p.request(true, bad.build);
		expect(p.has(false)).toBe(true);
		expect(p.has(true)).toBe(true);

		bad.reject(new Error('no canvas'));
		await flush();
		expect(p.failed(true)).toBe(true);
		expect(p.has(true)).toBe(false);
		expect(p.get(true)).toBeNull();

		ok.resolve(set('ok'));
		await flush();
		expect(p.failed(false)).toBe(false);
		expect(p.get(false)?.tall.name).toBe('ok-tall.jpg');
		expect(onchange).toHaveBeenCalledTimes(2);
	});

	it('stays quiet about a stale build that fails', async () => {
		const onchange = vi.fn();
		const p = new PreparedPictures(onchange);
		const old = deferred();
		const fresh = deferred();
		p.request(true, old.build);
		p.request(true, fresh.build);
		old.reject(new Error('gone'));
		await flush();
		expect(p.failed(true)).toBe(false);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('treats a build that throws at once as a failure', async () => {
		const p = new PreparedPictures();
		p.request(false, () => {
			throw new Error('no wheel');
		});
		await flush();
		expect(p.failed(false)).toBe(true);
		expect(p.get(false)).toBeNull();
	});
});
