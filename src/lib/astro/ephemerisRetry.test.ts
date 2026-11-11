import { describe, expect, it, vi } from 'vitest';

describe('initEphemeris', () => {
	it('retries after a failed load instead of remembering the failure', async () => {
		vi.resetModules();
		let calls = 0;
		vi.doMock('swisseph-wasm', () => ({
			default: class {
				async initSwissEph() {
					if (++calls === 1) throw new Error('wasm failed');
				}
				set_sid_mode() {}
			}
		}));
		const { initEphemeris } = await import('./ephemeris');
		await expect(initEphemeris()).rejects.toThrow('wasm failed');
		await expect(initEphemeris()).resolves.toBeUndefined();
		expect(calls).toBe(2);
		vi.doUnmock('swisseph-wasm');
	});
});
