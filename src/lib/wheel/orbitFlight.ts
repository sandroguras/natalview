import { blend, glyphRadius, phase, type Destination } from './build';
import { pointWindow } from './timeline';

export const distance = 1450;
export const coast = 400;

// Integrate a linear brake. All parts of the model reach the same resting pose.
export function coastSeconds(t: number) {
	const u = Math.min(t / coast, 1);
	return (coast / 1000) * u * (1 - u / 2);
}

type Position = { x: number; y: number; z: number };

// Work in projected wheel coordinates. The bend is perpendicular to the chord,
// so progress toward the glyph cannot reverse, even when starting behind the sun.
export function orbitFlight(start: Position, target: Destination, t: number) {
	const p = phase(t, coast, pointWindow(target.index, false).start - coast);
	const angle = (target.angle * Math.PI) / 180;
	const zoom = distance / (distance - start.z);
	const x0 = start.x * zoom,
		y0 = start.y * zoom;
	const dx = glyphRadius * Math.sin(angle) - x0,
		dy = glyphRadius * Math.cos(angle) - y0;
	const bend = 0.44 * p * (1 - p);
	const z = blend(start.z, 0, p) + 85 * Math.sin(Math.PI * p);
	const inverse = (distance - z) / distance;
	return { x: (x0 + p * dx - bend * dy) * inverse, y: (y0 + p * dy + bend * dx) * inverse, z, p };
}

export const homeTilt = (seconds: number) => ((10 + 3 * Math.sin(seconds * 0.28)) * Math.PI) / 180;

// Intersect the wheel bearing with the tilted ring. Perspective scales x and y
// equally, so a planet still points to its true longitude on the flat zodiac.
export function skyPosition(lon: number, radius: number, normal: Position) {
	const a = ((180 + lon) * Math.PI) / 180;
	const x = Math.cos(a),
		y = Math.sin(a);
	const z = -(normal.x * x + normal.y * y) / normal.z;
	const k = radius / Math.hypot(x, y, z);
	return { x: x * k, y: y * k, z: z * k };
}
