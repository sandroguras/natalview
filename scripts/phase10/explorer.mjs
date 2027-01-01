import { combine, deltaTSeconds } from './model.mjs';
import { explorer as previous } from '../phase9/explorer.mjs';
import { rise } from './observer.mjs';
import { corrections } from '../phase11/ranges.mjs';

import { VectorFromSphere, Spherical, MakeTime } from 'astronomy-engine';
export function explorer(core, extra, stars, ranges) {
	const adjust = corrections(ranges);
	const bytes = combine(core, extra);
	return class Explorer extends previous(bytes, stars) {
		catalogue = 'HYG 4.1';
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
		rise_trans_true_hor(...args) {
			return rise(this, ...args);
		}
	};
}
