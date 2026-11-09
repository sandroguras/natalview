// Its own file, so the ephemeris is never loaded here: the chips must cope with a page whose engine is not ready.
import { expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { formSunSign } from './homeTabs';

it('has no sign (and does not throw) while the ephemeris is not loaded', () => {
	expect(formSunSign({ date: '1992-06-03', time: '12:00', place: null, settings: { ...DEFAULT_SETTINGS } }, 'tropical')).toBeNull();
});
