// Invented Vedic reading requests for the tests: made-up longitudes, never anyone's birth data.
import type { ReadingTopic, VedicPayload } from '$lib/reading/types';
import type { Locale } from '$lib/i18n/locales';
import { nakshatraOf } from '$lib/vedic/nakshatra';
import { GRAHA_ORDER, type GrahaId } from '$lib/vedic/types';
import type { VedicRequest } from './vedicPrompt';

/** Sidereal longitudes: Lagna in Leo, Moon in Taurus (Rohini), Sun in Aries, Saturn in Aquarius. */
const LON: Record<GrahaId, number> = {
	sun: 15, moon: 45, mars: 100, mercury: 25, jupiter: 250, venus: 50, saturn: 300, rahu: 200, ketu: 20
};

const certain = (id: GrahaId) => ({
	id,
	lon: LON[id],
	retrograde: id === 'saturn' || id === 'rahu' || id === 'ketu',
	signs: [Math.floor(LON[id] / 30)],
	nakshatras: [nakshatraOf(LON[id]).index]
});

/** A chart with the birth time known: houses from the Lagna and a current period. */
export function knownTime(topic: ReadingTopic = 'personality', locale: Locale = 'en'): VedicRequest {
	const chart: VedicPayload = {
		timeKnown: true,
		houseBase: 'lagna',
		node: 'true',
		lagna: 130,
		grahas: GRAHA_ORDER.map(certain),
		dasha: { maha: 'ketu', antar: 'moon', mahaYearsLeft: 5, antarMonthsLeft: 3 }
	};
	return { mode: 'vedic', topic, locale, chart };
}

/**
 * A chart without a birth time. With `houseBase` 'moon' the Moon is certain and Mercury straddles two signs;
 * with null the Moon itself straddles Taurus and Gemini and touches two nakshatras.
 */
export function unknownTime(houseBase: 'moon' | null, locale: Locale = 'en'): VedicRequest {
	const grahas = GRAHA_ORDER.map(certain);
	if (houseBase === 'moon') {
		const mercury = grahas.find((g) => g.id === 'mercury')!;
		Object.assign(mercury, { lon: 29, signs: [0, 1], nakshatras: [nakshatraOf(29).index] });
	} else {
		const moon = grahas.find((g) => g.id === 'moon')!;
		Object.assign(moon, { lon: 52, signs: [1, 2], nakshatras: [nakshatraOf(52).index, nakshatraOf(64).index] });
	}
	return { mode: 'vedic', topic: 'love', locale, chart: { timeKnown: false, houseBase, node: 'mean', lagna: null, grahas, dasha: null } };
}
