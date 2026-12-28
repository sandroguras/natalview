import {
	ASTEROIDS,
	type AdvancedSettings,
	type AspectType,
	type AsteroidId,
	type BodyId,
	type ChartSettings
} from './types';

export const isAsteroid = (id: BodyId): id is AsteroidId => (ASTEROIDS as readonly BodyId[]).includes(id);

export const ASPECT_TYPES: readonly AspectType[] = ['conjunction', 'sextile', 'square', 'trine', 'opposition'];

/** An orb set by hand runs from 0 (exact only) to this many degrees, in steps of ORB_STEP. */
export const MAX_ORB = 15;
export const ORB_STEP = 0.5;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

const isOrb = (v: unknown): v is number =>
	typeof v === 'number' && v >= 0 && v <= MAX_ORB && Number.isInteger(v / ORB_STEP);

/** The chosen values in `order`; null when `v` is not a list of distinct values from it. */
function choices<T extends string>(v: unknown, order: readonly T[]): T[] | null {
	if (!Array.isArray(v) || new Set(v).size !== v.length || !v.every((x) => order.includes(x))) return null;
	return order.filter((x) => v.includes(x));
}

/**
 * Advanced settings from untrusted input, rebuilt in a fixed order so equal settings always read the same.
 * undefined when anything is malformed, and also when nothing differs from the standard chart.
 */
export function parseAdvanced(value: unknown): AdvancedSettings | undefined {
	if (!isObject(value) || !isObject(value.orbs)) return undefined;
	if (Object.keys(value).some((k) => k !== 'disabled' && k !== 'orbs' && k !== 'asteroids')) return undefined;
	const disabled = choices(value.disabled, ASPECT_TYPES);
	const asteroids = choices(value.asteroids, ASTEROIDS);
	if (!disabled || !asteroids) return undefined;

	const given = value.orbs;
	if (Object.keys(given).some((k) => !(ASPECT_TYPES as readonly string[]).includes(k))) return undefined;
	const orbs: AdvancedSettings['orbs'] = {};
	for (const type of ASPECT_TYPES) {
		const orb = given[type];
		if (orb === undefined) continue;
		if (!isOrb(orb)) return undefined;
		orbs[type] = orb;
	}

	if (!disabled.length && !asteroids.length && !Object.keys(orbs).length) return undefined;
	return { disabled, orbs, asteroids };
}

/** The chart settings alone, with `advanced` only when it is valid and changes something. */
export function cleanSettings(s: ChartSettings): ChartSettings {
	const advanced = parseAdvanced(s.advanced);
	return { zodiac: s.zodiac, houseSystem: s.houseSystem, node: s.node, ...(advanced ? { advanced } : {}) };
}
