import { afterEach, expect, it, vi } from 'vitest';
import { browserEngine } from './browserEngine';

const wasm = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]);
afterEach(() => {
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

it('recovers a truncated package without downloading the wasm twice', async () => {
	const fetchFile = vi
		.fn()
		.mockResolvedValueOnce(new Response(wasm))
		.mockResolvedValueOnce(new Response('x'))
		.mockResolvedValueOnce(new Response('ok'));
	vi.stubGlobal('fetch', fetchFile);
	const config = await browserEngine('/test/', wasm.length, 2);
	expect(fetchFile.mock.calls.map(([url]) => url)).toEqual([
		'/test/swisseph.wasm',
		'/test/swisseph.data',
		'/test/swisseph.data'
	]);
	expect(fetchFile.mock.calls[2][1].cache).toBe('reload');
	expect(new TextDecoder().decode(config.getPreloadedPackage())).toBe('ok');
	const receive = vi.fn();
	config.instantiateWasm({}, receive);
	expect(receive).toHaveBeenCalledWith(expect.any(WebAssembly.Instance));
});

it('rejects after one retry when the data server stays down', async () => {
	const fetchFile = vi.fn(async (url: string) =>
		url.endsWith('.wasm') ? new Response(wasm) : new Response(null, { status: 503 })
	);
	vi.stubGlobal('fetch', fetchFile);
	await expect(browserEngine('/', wasm.length, 2)).rejects.toThrow('503');
	expect(fetchFile).toHaveBeenCalledTimes(3);
});

it('bounds stalled requests and clears the timers', async () => {
	vi.useFakeTimers();
	vi.stubGlobal('fetch', (url: string, { signal }: RequestInit) =>
		url.endsWith('.wasm')
			? Promise.resolve(new Response(wasm))
			: new Promise((_, reject) => signal?.addEventListener('abort', () => reject(new Error('timeout'))))
	);
	const result = expect(browserEngine('/', wasm.length, 2)).rejects.toThrow('timeout');
	await vi.advanceTimersByTimeAsync(60000);
	await result;
	expect(vi.getTimerCount()).toBe(0);
});
