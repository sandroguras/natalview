import { eventSearch } from '../phase15/events.mjs';
import maxima from '../phase14/maxima.json' with { type: 'json' };
import * as A from 'astronomy-engine';
import { ObserverEngine } from './observer.mjs';
import { Compact, deltaTSeconds, names } from './engine.mjs';
import { EclipseEngine } from '../phase6/eclipse6.mjs';
import { planets } from '../phase6/model.mjs';
import { norm, lahiri, houses } from '../phase6/houses.mjs';
import { wrap } from './patches.mjs';
const systems = {
	P: 'placidus',
	W: 'whole-sign',
	K: 'koch',
	O: 'porphyry',
	C: 'campanus',
	E: 'equal',
	R: 'regiomontanus'
};
const offsets = { 1: 0, 0: 0.8832, 3: -1.4467 };
const time = (jd) => A.MakeTime(jd - 2451545);
function frame(t, flags) {
	if (flags & 32) return flags & 2048 ? null : A.Rotation_EQJ_ECL();
	return flags & 2048 ? A.Rotation_EQJ_EQD(t) : A.Rotation_EQJ_ECT(t);
}
class Eclipses extends EclipseEngine {
	// Contacts and visibility still use the full local geometry.
	indexedPeak(mean, lunar) {
		if (mean < 2415020.5 || mean >= 2488434.5) return undefined;
		const event = maxima[lunar ? 'LE' : 'SE'].find(([s]) => Math.abs(2451545 + s / 86400 - mean) < 1.5);
		if (!event) return undefined;
		const tt = 2451545 + event[0] / 86400;
		let ut = tt;
		for (let i = 0; i < 3; i++) ut = tt - deltaTSeconds(ut) / 86400;
		return ut;
	}
	deltaTSeconds(jd) {
		return deltaTSeconds(jd);
	}
}
export function explorer(bytes, stars) {
	A.SetDeltaTFunction((ut) => deltaTSeconds(ut + 2451545));
	const model = new Compact(bytes);
	const catalog = Object.entries(stars)
		.map(([id, [name, mag]]) => [name, id, ...Array(11).fill(''), mag].join(','))
		.join('\n');
	return class Explorer extends ObserverEngine {
		mode = 1;
		planetaryEvents = eventSearch(model, this);
		eclipses = new Eclipses();
		// Compatibility with the existing catalog parser and initialization call.
		SweModule = {
			FS: {
				readFile: (path) => {
					if (path !== '/sweph/sefstars.txt') throw Error('Unknown catalog');
					return catalog;
				}
			}
		};
		async initSwissEph() {
			return this;
		}
		set_sid_mode(mode) {
			if (!Object.hasOwn(offsets, mode)) throw RangeError('Unsupported zodiac');
			this.mode = mode;
		}
		get_ayanamsa_ut(jd) {
			return lahiri(time(jd).tt / 36525) + offsets[this.mode];
		}
		shift(jd, flags) {
			return flags & 65536 ? this.get_ayanamsa_ut(jd) + A.e_tilt(time(jd)).dpsi / 3600 : 0;
		}
		houses_ex(jd, flags, lat, lon, key) {
			const shift = this.shift(jd, flags);
			const tilt = A.e_tilt(time(jd));
			const h = houses(
				jd,
				lat,
				wrap(lon),
				systems[key],
				tilt.tobl,
				tilt.dpsi / 3600,
				0,
				norm(this.sidtime(jd) * 15 + lon)
			);
			const asc = norm(h.asc - shift);
			return {
				ascmc: [asc, norm(h.mc - shift), norm(this.sidtime(jd) * 15 + lon), norm(h.vertex - shift)],
				cusps: [
					0,
					...h.cusps.map((v, i) => (key === 'W' ? norm(30 * Math.floor(asc / 30) + 30 * i) : norm(v - shift)))
				]
			};
		}
		longitudeSpeed(jd, id, flags) {
			if (jd < 2378496.5 || jd >= 2597641.5) {
				const v = this.calc_ut(jd, id, flags);
				return { lon: v[0], speed: v[3] };
			}
			const p = model.bodyPosition(jd, names[id], flags & 65536 ? 'sidereal-lahiri' : 'tropical');
			if (flags & 65536) p.lon = norm(p.lon - offsets[this.mode]);
			return p;
		}
		calc_ut(jd, id, flags = 2) {
			const t = time(jd);
			if (id === -1) {
				const e = A.e_tilt(t);
				return [e.tobl, e.mobl, e.dpsi / 3600, e.deps / 3600, 0, 0];
			}
			if (id >= 10 && id !== 14) {
				if (!names[id]) throw RangeError('Unsupported body');
				const p = model.bodyPosition(jd, names[id], flags & 65536 ? 'sidereal-lahiri' : 'tropical');
				return [norm(p.lon - (flags & 65536 ? offsets[this.mode] : 0)), 0, 0, p.speed, 0, 0];
			}
			if (id === 0 && flags & 16384 && flags & 4096 && flags & 32) return this.eclipses.solarState(jd);
			const body = planets[id];
			const at = (d) => {
				const epoch = d ? time(jd + d) : t;
				const geo = !(flags & (8 | 16384));
				let v =
					flags & 16384
						? A.BaryState(body, epoch)
						: geo
							? A.GeoVector(body, epoch, !(flags & 16))
							: A.HelioState(body, epoch);
				if (geo && flags & 16) {
					const planet = A.HelioVector(body, epoch),
						earth = A.HelioVector(A.Body.Earth, epoch);
					v = new A.Vector(planet.x - earth.x, planet.y - earth.y, planet.z - earth.z, epoch);
				}
				const r = frame(epoch, flags);
				if (r) v = A.RotateVector(r, v);
				if (flags & 4096) return [v.x, v.y, v.z];
				const p = A.SphereFromVector(v);
				const tt = epoch.tt + 2451545;
				if (geo && !(flags & (16 | 32 | 64)) && tt >= 2378496.5 && tt < 2597642.5) {
					if (flags & 2048) {
						const q = model.sky(tt, id);
						return [q.ra, q.dec, p.dist];
					}
					const q = model.grid(tt, id);
					return [norm(q.lon - this.shift(jd + d, flags)), model.latitude(tt, id), p.dist, q.speed];
				}
				return [norm(p.lon - this.shift(jd + d, flags)), p.lat, p.dist];
			};
			const v = at(0);
			if (!(flags & 256)) return [...v.slice(0, 3), 0, 0, 0];
			const a = at(-0.001),
				b = at(0.001);
			return [
				...v.slice(0, 3),
				...a
					.slice(0, 3)
					.map((x, i) => (i === 0 && !(flags & 4096) ? (v[3] ?? wrap(b[i] - x) / 0.002) : (b[i] - x) / 0.002))
			];
		}
		fixstar2_mag(key) {
			return stars[key.replace(/^,/, '')]?.[1] ?? null;
		}
		fixstar2_ut(key, jd, flags) {
			const row =
				key === ',V645 Cen'
					? Object.values(stars).find((s) => s[0] === 'Proxima Centauri')
					: stars[key.replace(/^,/, '')];
			if (!row) return null;
			const t = time(jd),
				years = t.tt / 365.25;
			const xyz = row.slice(2, 5).map((x, i) => (x + row[5 + i] * years) * 206264.806);
			const v = new A.Vector(...xyz, t),
				r = frame(t, flags);
			const q = A.SphereFromVector(r ? A.RotateVector(r, v) : v);
			return [norm(q.lon - this.shift(jd, flags)), q.lat, q.dist, 0, 0, 0];
		}
		// Unsupported visibility predictions must never yield a fabricated event.
		heliacal_ut() {
			return null;
		}
		sol_eclipse_when_loc(...args) {
			return this.eclipses.sol_eclipse_when_loc(...args);
		}
		lun_eclipse_when_loc(...args) {
			return this.eclipses.lun_eclipse_when_loc(...args);
		}
		sol_eclipse_when_glob(...args) {
			return this.eclipses.sol_eclipse_when_glob(...args);
		}
		lun_eclipse_when(...args) {
			return this.eclipses.lun_eclipse_when(...args);
		}
		sol_eclipse_where(...args) {
			return this.eclipses.sol_eclipse_where(...args);
		}
		lun_eclipse_how(...args) {
			return this.eclipses.lun_eclipse_how(...args);
		}
	};
}
