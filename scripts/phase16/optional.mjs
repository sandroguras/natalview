import { toHorizon } from 'sizuste-ephemeris/sky';
import { lunarContacts } from 'sizuste-ephemeris/eclipses';
import { makeHeliocentric } from 'sizuste-ephemeris/motion';
import { localOverlap, visualMagnitude, solarDirections, elementsFromFixed } from '../phase19/sky.mjs';
import { createSidereal } from 'sizuste-ephemeris/sidereal';
import { createObserver, timedSector } from 'sizuste-ephemeris/observer';
import { asteroids, asteroidModel, stellarModel } from 'sizuste-ephemeris/stellar';
import { searchStarOccultations, nextLongitude, nextNode, nextLunarApsis, phenomena } from 'sizuste-ephemeris/events';
import { deltaTSeconds } from '../phase7/engine.mjs';
function stateFor(engine) {
	const positionTT = (t, id, eq) => {
		let jd = t;
		for (let i = 0; i < 3; i++) jd = t - deltaTSeconds(jd) / 86400;
		const [a, b, distance, speed, latSpeed, distanceSpeed] = engine.calc_ut(jd, id, eq ? 2050 : 258);
		return eq ? { ra: a, dec: b, distance } : { lon: a, lat: b, distance, speed, latSpeed, distanceSpeed };
	};

	return positionTT;
}
export function skyEvents(engine) {
	const state = stateFor(engine);
	const observer = createObserver(
		(jd, lon) => ({ tt: jd + deltaTSeconds(jd) / 86400, sidereal: engine.sidtime(jd) * 15 + lon }),
		state
	);
	return {
		localEclipseUT: (jd, site, id = 0) => localOverlap(observer.horizontalPosition, jd, site, id),
		timedGauquelinUT: (jd, id, site, method = 2, refraction) =>
			timedSector(observer, jd, id, site, method, refraction),
		magnitudeTT: (t, id) => visualMagnitude(state, t, id),
		nextLongitudeTT(start, id, target) {
			if (id !== 0 && id !== 1) throw RangeError('Expected Sun or Moon');
			return nextLongitude((t) => state(t, id), start, target, id === 0 ? 365.25 : 27.32);
		},
		nextMoonNodeTT: (t) => nextNode(state, t),
		nextLunarApsisTT: (t) => nextLunarApsis(state, t),
		phenomenaTT: (t, id) => phenomena(state, t, id)
	};
}
export function optionalData(manifest, stars, request = fetch) {
	const precision = new WeakMap();
	const pending = new Map();
	let model, rows, orbit;
	const minor = new Map();
	const aliases = new Map();
	function load(name) {
		if (!pending.has(name)) {
			const task = (async () => {
				const file = manifest[name];
				const res = await request('/sizuste-16/' + file, { referrerPolicy: 'no-referrer' });
				if (!res.ok) throw Error('Optional table unavailable');
				const bytes = new Uint8Array(await res.arrayBuffer());
				const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (b) =>
					b.toString(16).padStart(2, '0')
				).join('');
				if (hash !== file.split('.')[0]) throw Error('Invalid optional table');
				return bytes;
			})();
			pending.set(name, task);
			task.catch(() => pending.delete(name));
		}
		return pending.get(name);
	}
	async function prepareStars() {
		if (model) return;
		const [data, bytes] = await Promise.all([load('stars.json'), load('stellar.bin')]);
		if (model) return;
		const catalog = JSON.parse(new TextDecoder().decode(data));
		// The optional catalog is a superset and its order can change. Resolve
		// duplicate names only by explicit HYG identifier.
		const byName = new Map();
		for (const [id, row] of Object.entries(catalog)) {
			byName.set(row.name, byName.has(row.name) ? null : id);
		}
		const seen = new Set();
		for (const [key, [name]] of Object.entries(stars)) {
			const id = Object.hasOwn(catalog, key) ? key : byName.get(name);
			if (!id || catalog[id].name !== name || seen.has(id)) throw Error('Invalid star mapping for ' + key);
			aliases.set(key, id);
			seen.add(id);
		}
		rows = catalog;
		model = stellarModel(bytes);
	}
	function row(key) {
		const id = aliases.get(key) ?? key;
		if (!Object.hasOwn(rows, id)) throw RangeError('Unknown star designation');
		return rows[id];
	}
	return {
		async orbitalElementsTT(t, id, options) {
			if (t >= 2488434.5) throw RangeError('Unsupported orbit');
			if (!orbit) {
				const [meta, data] = await Promise.all([load('orbits.json'), load('orbits.bin')]);
				orbit ??= makeHeliocentric(
					{ start: 2415020.5, end: 2488434.5 },
					JSON.parse(new TextDecoder().decode(meta)),
					data
				);
			}
			const { position, velocity } = orbit.fixed(t, id);
			return elementsFromFixed(position, velocity, id, options);
		},
		async localOccultationUT(engine, seed, site, target) {
			if (typeof target === 'number') {
				if (!Number.isInteger(target) || target < 2 || target > 9) throw RangeError('Expected planet or star');
				return engine.skyEvents.localEclipseUT(seed, site, target);
			}
			await prepareStars();
			const star = row(target);
			const state = stateFor(engine);
			const { horizontalPosition } = createObserver(
				(jd, lon) => ({ tt: jd + deltaTSeconds(jd) / 86400, sidereal: engine.sidtime(jd) * 15 + lon }),
				state
			);
			return localOverlap(
				(jd, id, where) => {
					if (id === 1) return horizontalPosition(jd, id, where);
					const { ra, dec } = model(jd + deltaTSeconds(jd) / 86400, star);
					const altitude = toHorizon(ra, dec, engine.sidtime(jd) * 15 + where.lon, where.lat)[1];
					return { ra, dec, altitude, semidiameter: 0 };
				},
				seed,
				site
			);
		},
		async localLunarEclipseUT(engine, seed, site) {
			const [bytes, orientation] = await Promise.all([load('lunar.bin'), this.sidereal(engine)]);
			const lunarState = solarDirections(bytes, stateFor(engine));
			const julianTT = (jd) => jd + deltaTSeconds(jd) / 86400;
			function universalTime(tt) {
				let jd = tt;
				for (let i = 0; i < 4; i++) jd += tt - julianTT(jd);
				return jd;
			}

			if (!Number.isFinite(seed)) throw RangeError('Invalid lunar eclipse seed');
			const event = lunarContacts(lunarState, julianTT(seed));
			if (!event) return null;
			const observer = createObserver(
				(jd, lon) => ({ tt: julianTT(jd), sidereal: orientation.siderealTimeUT(jd, lon) }),
				lunarState
			);
			const contacts = Object.entries(event.times)
				.sort((a, b) => a[1] - b[1])
				.map(([phase, jdTT]) => {
					const jdUT = universalTime(jdTT);
					const { altitude, azimuth, semidiameter } = observer.horizontalPosition(jdUT, 1, site);
					return { phase, jdTT, jdUT, altitude, azimuth, visible: altitude + semidiameter + 34 / 60 >= 0 };
				});
			const crossings = observer
				.horizonEvents(contacts[0].jdUT, contacts.at(-1).jdUT, 1, site)
				.filter((e) => e.type === 'rise' || e.type === 'set');
			return {
				type: event.type,
				contacts,
				crossings,
				visible: contacts.some((c) => c.visible) || crossings.length > 0
			};
		},
		async localSolarUT(engine, seed, site) {
			const [bytes, orientation] = await Promise.all([load('limbs.bin'), this.sidereal(engine)]);
			const { horizontalPosition } = createObserver(
				(jd, lon) => ({ tt: jd + deltaTSeconds(jd) / 86400, sidereal: orientation.siderealTimeUT(jd, lon) }),
				solarDirections(bytes, stateFor(engine))
			);
			return localOverlap(horizontalPosition, seed, site);
		},
		async sidereal(engine, mode = 'lahiri') {
			if (mode.startsWith('true-')) await prepareStars();
			if (!precision.has(engine)) {
				const bytes = await load('orientation.bin');
				const julianTT = (jd) => jd + deltaTSeconds(jd) / 86400;
				const positionTT = stateFor(engine);
				const { horizonEvents } = createObserver(
					(jd, lon) => ({ tt: julianTT(jd), sidereal: engine.sidtime(jd) * 15 + lon }),
					positionTT
				);
				const fixedStarTT = (t, key) => {
					if (!model) throw Error('Prepare stars before using a stellar origin');
					const found = Object.values(rows).find((star) => star.name === key);
					return model(t, found ?? row(key));
				};
				precision.set(engine, createSidereal(bytes, { julianTT, positionTT, horizonEvents, fixedStarTT }));
			}
			return precision.get(engine);
		},
		prepareStars,
		get ready() {
			return !!model;
		},
		apparent(t, key) {
			return model(t, row(key));
		},
		async asteroidTT(t, id) {
			if (!Number.isInteger(id) || !Object.hasOwn(asteroids, id)) throw RangeError('Unsupported minor planet');
			if (!minor.has(id)) minor.set(id, asteroidModel(id, await load('minor-' + id + '.bin')));
			return minor.get(id)(t);
		},
		async starOccultations(engine, key, start, end) {
			await prepareStars();
			const star = row(key);
			return searchStarOccultations(
				(t, id, eq) => {
					let jd = t;
					for (let i = 0; i < 3; i++) jd = t - deltaTSeconds(jd) / 86400;
					const [a, b, distance, speed] = engine.calc_ut(jd, id, eq ? 2050 : 258);
					return eq ? { ra: a, dec: b, distance } : { lon: a, lat: b, speed };
				},
				(t) => model(t, star, true),
				start,
				end
			);
		}
	};
}
