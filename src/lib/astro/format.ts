export const norm360 = (x: number) => ((x % 360) + 360) % 360;

/** Sign, degree and arcminute of a longitude, truncated to whole arcminutes. */
export function formatLon(lon: number): { sign: number; deg: number; min: number } {
	const totalMinutes = Math.floor(norm360(lon) * 60 + 1e-9);
	const sign = Math.floor(totalMinutes / 1800) % 12;
	const inSign = totalMinutes % 1800;
	return { sign, deg: Math.floor(inSign / 60), min: inSign % 60 };
}

export function formatDegMin(lon: number): string {
	const { deg, min } = formatLon(lon);
	return `${deg}°${String(min).padStart(2, '0')}'`;
}

/** Orb as degrees and arcminutes, e.g. 1°18'. */
export function formatOrb(orb: number): string {
	const m = Math.floor(orb * 60 + 1e-9);
	return `${Math.floor(m / 60)}°${String(m % 60).padStart(2, '0')}'`;
}
