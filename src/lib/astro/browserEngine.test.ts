import { afterEach, expect, it, vi } from 'vitest';
import { download } from './browserEngine';
afterEach(() => {
	vi.unstubAllGlobals();
	vi.useRealTimers();
});
it('retries a truncated table while preserving other concurrent downloads', async () => {
	const fetchFile = vi
		.fn()
		.mockResolvedValueOnce(new Response('ab'))
		.mockResolvedValueOnce(new Response('x'))
		.mockResolvedValueOnce(new Response('ok'));
	vi.stubGlobal('fetch', fetchFile);
	const [core, extra] = await Promise.all([download('/core', 2), download('/extra', 2)]);
	expect(fetchFile.mock.calls.map(([url]) => url)).toEqual(['/core', '/extra', '/extra']);
	expect(fetchFile.mock.calls[2][1].cache).toBe('reload');
	expect(new TextDecoder().decode(core)).toBe('ab');
	expect(new TextDecoder().decode(extra)).toBe('ok');
});
it('rejects after one retry when the server stays down', async () => {
	const f = vi.fn(async () => new Response(null, { status: 503 }));
	vi.stubGlobal('fetch', f);
	await expect(download('/core', 2)).rejects.toThrow('503');
	expect(f).toHaveBeenCalledTimes(2);
});
it('bounds stalled requests and clears the timers', async () => {
	vi.useFakeTimers();
	vi.stubGlobal(
		'fetch',
		(_url: string, { signal }: RequestInit) =>
			new Promise((_, reject) => signal?.addEventListener('abort', () => reject(new Error('timeout'))))
	);
	const result = expect(download('/core', 2)).rejects.toThrow('timeout');
	await vi.advanceTimersByTimeAsync(60000);
	await result;
	expect(vi.getTimerCount()).toBe(0);
});
