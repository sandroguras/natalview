import { describe, expect, it, vi } from 'vitest';
import { PreparedPictures } from './prepared';
import type { Format as Picture } from './sharePlan';

type Set = Record<Picture, File>;
const set = (tag: string): Set => ({
	tall: new File([tag], `${tag}-tall.png`, { type: 'image/png' }),
	instagram: new File([tag], `${tag}-instagram.png`, { type: 'image/png' })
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
	it('ignores a build that finishes after a newer request', async () => {
		const p = new PreparedPictures();
		const old = deferred();
		const fresh = deferred();
		p.request(old.build);
		p.request(fresh.build);

		fresh.resolve(set('fresh'));
		await flush();
		old.resolve(set('old'));
		await flush();
		expect(p.get()?.tall.name).toBe('fresh-tall.png');
	});

	it('returns nothing while the newest build is still running', async () => {
		const p = new PreparedPictures();
		const first = deferred();
		const second = deferred();
		p.request(first.build);
		first.resolve(set('first'));
		await flush();
		expect(p.get()?.tall.name).toBe('first-tall.png');

		p.request(second.build);
		expect(p.get()).toBeNull();
		second.resolve(set('second'));
		await flush();
		expect(p.get()?.tall.name).toBe('second-tall.png');
	});

	it('reports pending, failed and ready, and calls onchange when a build settles', async () => {
		const onchange = vi.fn();
		const p = new PreparedPictures(onchange);
		expect(p.has()).toBe(false);
		const bad = deferred();
		p.request(bad.build);
		expect(p.has()).toBe(true);
		bad.reject(new Error('no canvas'));
		await flush();
		expect(p.failed()).toBe(true);
		expect(p.has()).toBe(false);
		expect(p.get()).toBeNull();

		const ok = deferred();
		p.request(ok.build);
		expect(p.failed()).toBe(false);
		ok.resolve(set('ok'));
		await flush();
		expect(p.get()?.tall.name).toBe('ok-tall.png');
		expect(onchange).toHaveBeenCalledTimes(2);
	});

	it('stays quiet about a stale build that fails', async () => {
		const onchange = vi.fn();
		const p = new PreparedPictures(onchange);
		const old = deferred();
		const fresh = deferred();
		p.request(old.build);
		p.request(fresh.build);
		old.reject(new Error('gone'));
		await flush();
		expect(p.failed()).toBe(false);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('treats a build that throws at once as a failure', async () => {
		const p = new PreparedPictures();
		p.request(() => {
			throw new Error('no wheel');
		});
		await flush();
		expect(p.failed()).toBe(true);
		expect(p.get()).toBeNull();
	});
});
