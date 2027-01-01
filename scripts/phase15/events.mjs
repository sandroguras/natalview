import { searchConjunctions, searchOccultations, searchMutualOccultations } from 'sizuste-ephemeris/events';
import { deltaTSeconds } from '../phase7/engine.mjs';
const tt = (ut) => ut + deltaTSeconds(ut) / 86400;
function ut(t) {
	let jd = t;
	for (let i = 0; i < 3; i++) jd = t - deltaTSeconds(jd) / 86400;
	return jd;
}
export function eventSearch(model, engine) {
	const longitude = (t, id) => model.grid(t, id);
	const state = (t, id, equatorial) => {
		if (!equatorial)
			return { ...longitude(t, id), lat: model.latitude(t, id), distance: engine.calc_ut(ut(t), id, 2)[2] };
		const [ra, dec, distance] = engine.calc_ut(ut(t), id, 2050);
		return { ra, dec, distance };
	};
	return {
		conjunctions(a, b, start, end) {
			return searchConjunctions(
				(t, id) => ({ ...longitude(t, id), lat: model.latitude(t, id) }),
				a,
				b,
				start,
				end
			);
		},
		occultations(id, start, end) {
			return searchOccultations(state, id, start, end);
		},
		mutualOccultations(a, b, start, end) {
			return searchMutualOccultations(state, a, b, start, end);
		},
		// The existing meeting view uses civil Julian days and its selected zodiac.
		meetings(start, end) {
			const from = tt(start),
				until = tt(end);
			if (from < 2415020.5 || until >= 2488434.5) return null;
			return this.conjunctions(5, 6, from, until + 1e-9).map((e) => ut(e.jdTT));
		}
	};
}
