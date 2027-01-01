import { expect, it, vi } from 'vitest';
it('keeps the common table usable and retries a failed extension', async () => {
	vi.resetModules();
	const real = await vi.importActual<typeof import('./sizuste')>('./sizuste');
	const loadExtended = vi.fn(real.loadExtended).mockRejectedValueOnce(Error('extension failed'));
	vi.doMock('./sizuste', () => ({ ...real, loadExtended }));
	try {
		const { initCharts, initEphemeris, bodyPosition } = await import('./ephemeris');
		await initCharts();
		const before = bodyPosition(2451545, 'moon', 'tropical');
		await expect(initEphemeris()).rejects.toThrow('extension failed');
		expect(bodyPosition(2451545, 'moon', 'tropical')).toEqual(before);
		await Promise.all([initEphemeris(), initEphemeris()]);
		expect(loadExtended).toHaveBeenCalledTimes(2);
		expect(bodyPosition(2451545, 'moon', 'tropical')).toEqual(before);
	} finally {
		vi.doUnmock('./sizuste');
		vi.resetModules();
	}
});
