import { optionalData, skyEvents } from '../phase16/optional.mjs';
import { combine, deltaTSeconds } from './model.mjs';
import { explorer as previous } from '../phase9/explorer.mjs';
import { rise } from './observer.mjs';
import { corrections } from '../phase11/ranges.mjs';

import { VectorFromSphere, Spherical, MakeTime } from 'astronomy-engine';
export function explorer(core, extra, stars, ranges, manifest) {
	const optional = manifest ? optionalData(manifest, stars) : null;
	const adjust = corrections(ranges);
	const bytes = combine(core, extra);
	return class Explorer extends previous(bytes, stars) {
		catalogue = 'HYG 4.1';
		optional = optional;
		skyEvents = skyEvents(this);
		orbitalElementsTT(t, id, options) {
			return optional.orbitalElementsTT(t, id, options);
		}
		localOccultationUT(seed, site, target) {
			return optional.localOccultationUT(this, seed, site, target);
		}
		localLunarEclipseUT(seed, site) {
			return optional.localLunarEclipseUT(this, seed, site);
		}
		localSolarUT(seed, site) {
			return optional.localSolarUT(this, seed, site);
		}
		sidereal(mode) {
			return optional.sidereal(this, mode);
		}
		jyotish = null;
		precisionMode(jd, flags) {
			if (!this.jyotish || !(flags & 65536) || jd < 2415020.51 || jd >= 2488434.49) return null;
			return this.mode === 1 ? 'lahiri' : this.mode === 0 ? 'fagan-bradley' : null;
		}
		shift(jd, flags) {
			const mode = this.precisionMode(jd, flags);
			return mode ? this.jyotish.ayanamshaTT(jd + deltaTSeconds(jd) / 86400, mode) : super.shift(jd, flags);
		}
		longitudeSpeed(jd, id, flags) {
			const mode = this.precisionMode(jd, flags);
			if (!mode) return super.longitudeSpeed(jd, id, flags);
			const t = jd + deltaTSeconds(jd) / 86400;
			if (id < 10) return this.jyotish.siderealPositionTT(t, id, mode);
			const p = super.longitudeSpeed(jd, id, flags & ~65536);
			return { ...p, lon: (p.lon - this.shift(jd, flags) + 360) % 360 };
		}
		apparentStar(key, jd, flags) {
			const t = jd + deltaTSeconds(jd) / 86400;
			if (!optional?.ready || t < 2415020.5 || t >= 2488434.5) return this.fixstar2_ut(',' + key, jd, flags);
			const p = optional.apparent(t, key);
			return [(p.lon - this.shift(jd, flags) + 360) % 360, p.lat];
		}
		asteroidTT(t, id) {
			return optional.asteroidTT(t, id);
		}
		starOccultations(key, start, end) {
			return optional.starOccultations(this, key, start, end);
		}
		solarModel = 'DE440s';
		constructor() {
			super();
			// Use the same apparent directions for the eclipse shadow and the phase display.
			const original = this.eclipses.eclipseVectors.bind(this.eclipses);
			this.eclipses.eclipseVectors = (jd) => {
				if (jd < 2378496.5 || jd >= 2597641.5) return original(jd);
				const vector = (id) => {
					const [ra, dec, d] = this.calc_ut(jd, id, 2050);
					const v = VectorFromSphere(new Spherical(dec, ra, d * 149597870.7), MakeTime(jd - 2451545));
					return [v.x, v.y, v.z];
				};
				return { sun: vector(0), moon: vector(1) };
			};
		}
		calc_ut(jd, id, flags = 2) {
			if (id >= 0 && this.precisionMode(jd, flags) && !(flags & (2048 | 4096 | 16384 | 8 | 32))) {
				const state = this.calc_ut(jd, id, flags & ~65536);
				state[0] = (state[0] - this.shift(jd, flags) + 360) % 360;
				if (flags & 256) state[3] -= (this.shift(jd + 0.001, flags) - this.shift(jd - 0.001, flags)) / 0.002;
				return state;
			}
			const state = super.calc_ut(jd, id, flags);
			if (id === 0 && flags & 16384 && flags & 4096 && flags & 32)
				return adjust.solar(jd + deltaTSeconds(jd) / 86400, state);
			if (id === 1 && !(flags & (8 | 16 | 32 | 64 | 4096 | 16384))) {
				const tt = jd + deltaTSeconds(jd) / 86400;
				state[2] += adjust.distance(tt);
				if (flags & 256) state[5] += (adjust.distance(tt + 0.001) - adjust.distance(tt - 0.001)) / 0.002;
			}
			return state;
		}
		light(jd, id) {
			const result = super.light(jd, id);
			if (result && id >= 2 && id <= 9 && jd >= 2415020.51 && jd < 2488434.49)
				result.mag = this.skyEvents.magnitudeTT(jd + deltaTSeconds(jd) / 86400, id);
			return result;
		}
		rise_trans_true_hor(...args) {
			return rise(this, ...args);
		}
	};
}
