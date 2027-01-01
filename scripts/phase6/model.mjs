import { grid } from './grid.mjs';
import * as A from 'astronomy-engine';
import { norm, houses, lahiri, lunar } from './houses.mjs';
import maxima from '../phase14/maxima.json' with { type: 'json' };
export const names = [
	'sun',
	'moon',
	'mercury',
	'venus',
	'mars',
	'jupiter',
	'saturn',
	'uranus',
	'neptune',
	'pluto',
	'mean-node',
	'true-node',
	'mean-lilith',
	null,
	'earth',
	'chiron',
	null,
	'ceres',
	'pallas',
	'juno',
	'vesta'
];
export const planets = names.map((n) => n && n[0].toUpperCase() + n.slice(1));
const epoch = 2451545;
const delta = (x) => norm(x + 180) - 180;
export class Model {
	constructor(bytes, primary, lookup) {
		if (lookup) {
			this.grid = lookup;
			return;
		}
		if (bytes.length !== 439760) this.grid = grid(bytes);
		this.table = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
		this.primary = primary;
	}
	use(jd) {
		return jd >= 2415020.5 && jd < 2488434.5 && this.primary;
	}
	julianTT(jd) {
		return this.use(jd) ? this.primary.julianTT(jd) : jd + A.DeltaT_EspenakMeeus(jd - epoch) / 86400;
	}
	minor(tt, id) {
		// Twelve-point local interpolation in a continuous longitude chart.
		const x = (tt - 2378131.5) / 10,
			k = Math.floor(x),
			offset = (id === 15 ? 0 : id - 16) * 21988;
		if (k < 5 || k + 6 >= 21988) throw RangeError('Minor body epoch outside table');
		const at = (i) => this.table.getInt32(4 * (offset + i), true) / 1e6;
		const base = at(k);
		let sum = base;
		for (let i = -5; i <= 6; i++) {
			let weight = 1;
			for (let j = -5; j <= 6; j++) if (i !== j) weight *= (x - k - j) / (i - j);
			sum += weight * delta(at(k + i) - base);
		}
		return norm(sum);
	}
	longitude(tt, id, sidereal) {
		const t = A.AstroTime.FromTerrestrialTime(tt - epoch),
			c = t.tt / 36525;
		let lon;
		if (id >= 15) lon = this.minor(tt, id);
		else if (id === 10 || id === 12) lon = lunar(c, id === 12) + A.e_tilt(t).dpsi / 3600;
		else
			lon =
				id === 0
					? A.SunPosition(t).elon
					: id === 1
						? A.EclipticGeoMoon(t).lon
						: A.Ecliptic(A.GeoVector(planets[id], t, true)).elon;
		return norm(lon - (sidereal ? lahiri(c) + A.e_tilt(t).dpsi / 3600 : 0));
	}
	// A chord in the lunar orbital plane defines its node. The adjacent
	// half chords give the rate and share both endpoints with the full chord.
	node(tt, sidereal) {
		const time = (d) => A.AstroTime.FromTerrestrialTime(tt - epoch + d);
		const h = 0.01;
		const a = A.GeoMoon(time(-h)),
			b = A.GeoMoon(time(0)),
			c = A.GeoMoon(time(h));
		const angle = (left, right, d) => {
			const t = time(d),
				r = A.Rotation_EQJ_ECT(t);
			const p = A.RotateVector(r, left),
				q = A.RotateVector(r, right);
			const node = (Math.atan2(p.y * q.z - p.z * q.y, p.x * q.z - p.z * q.x) * 180) / Math.PI;
			return norm(node - (sidereal ? lahiri(t.tt / 36525) + A.e_tilt(t).dpsi / 3600 : 0));
		};
		return { lon: angle(a, c, 0), speed: delta(angle(b, c, h / 2) - angle(a, b, -h / 2)) / h };
	}
	bodyPosition(jd, name, zodiac) {
		if (this.use(jd)) return this.primary.bodyPosition(jd, name, zodiac);
		const id = names.indexOf(name),
			tt = this.julianTT(jd),
			at = (d) => this.longitude(tt + d, id, zodiac === 'sidereal-lahiri');
		if (id === 11) return this.node(tt, zodiac === 'sidereal-lahiri');
		if (this.grid && (id < 10 || id >= 15)) {
			const point = this.grid(tt, id);
			if (zodiac === 'sidereal-lahiri') {
				const shift = (d) =>
					lahiri((tt + d - epoch) / 36525) +
					A.e_tilt(A.AstroTime.FromTerrestrialTime(tt + d - epoch)).dpsi / 3600;
				point.lon = norm(point.lon - shift(0));
				point.speed -= (shift(0.002) - shift(-0.002)) / 0.004;
			}
			return point;
		}
		return { lon: at(0), speed: delta(at(0.002) - at(-0.002)) / 0.004 };
	}
	houseData(jd, lat, lng, system, zodiac) {
		if (this.use(jd) && Math.abs(lat) < 90) return this.primary.houseData(jd, lat, lng, system, zodiac);
		const t = A.AstroTime.FromTerrestrialTime(this.julianTT(jd) - epoch),
			{ tobl, dpsi } = A.e_tilt(t);
		return houses(
			jd,
			Math.max(-89.999999, Math.min(89.999999, lat)),
			lng,
			system,
			tobl,
			dpsi / 3600,
			zodiac === 'sidereal-lahiri' ? lahiri(t.tt / 36525) + dpsi / 3600 : 0
		);
	}
	nextEclipse(jd, body) {
		const kinds = { A: 'annular', P: 'partial', T: 'total', H: 'hybrid', N: 'penumbral' };
		const start = (this.julianTT(jd) - epoch) * 86400;
		const [s, key] = maxima[body === 'sun' ? 'SE' : 'LE'].find(([s]) => s > start + 2) ?? [];
		if (!key) throw RangeError('Outside eclipse index');
		const tt = epoch + s / 86400;
		let ut = tt;
		for (let i = 0; i < 3; i++) ut += tt - this.julianTT(ut);
		return { jd: ut, kind: kinds[key] };
	}
}
