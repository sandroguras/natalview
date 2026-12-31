import type { GrahaId, PointId } from './types';

/** The seven planets that have a sign of strength and of weakness (Rahu and Ketu are left out, as most schools do). */
export type Planet = Exclude<GrahaId, 'rahu' | 'ketu'>;
export type Dignity = 'exalted' | 'own' | 'debilitated';

/** Signs 0 (Aries) to 11 (Pisces). */
const EXALTED: Record<Planet, number> = { sun: 0, moon: 1, mars: 9, mercury: 5, jupiter: 3, venus: 11, saturn: 6 };
const OWN: Record<Planet, number[]> = {
	sun: [4],
	moon: [3],
	mars: [0, 7],
	mercury: [2, 5],
	jupiter: [8, 11],
	venus: [1, 6],
	saturn: [9, 10]
};

/**
 * A planet's strength in a sign. Exaltation counts before rulership: Mercury in Virgo, which it both rules and is
 * exalted in, is read as exalted. The sign of weakness is the one opposite exaltation.
 */
export function dignityOf(id: PointId, sign: number): Dignity | null {
	if (!(id in EXALTED)) return null;
	const p = id as Planet;
	if (EXALTED[p] === sign) return 'exalted';
	if (OWN[p].includes(sign)) return 'own';
	if ((EXALTED[p] + 6) % 12 === sign) return 'debilitated';
	return null;
}
