import { blend, glyphRadius, phase, type Destination } from './build';
import { pointWindow } from './timeline';

export const distance = 1450;
export const coast = 400;

// Integrate a linear brake. All parts of the model reach the same resting pose.
export function coastSeconds(t: number) {
	const u = Math.min(t / coast, 1);
	return (coast / 1000) * u * (1 - u / 2);
}

// One unhurried axial turn every three minutes, including during the cast.
export const earthAngle = (seconds: number) => -1.75 + (seconds * 2 * Math.PI) / 180;

export const earthOpacity = (t: number) => 1 - phase(t, 2300, 1550);

type Position = { x: number; y: number; z: number };

// Each pinion starts with the same clockwise drive. The second movement
// indexes each body to its own bearing, with no reversal at the zero seam.
export const driveDegrees = 105;
export const drive = (t: number) => phase(t, 80, 1550);

export function orbitFlight(start: Position, target: Destination, t: number) {
	const arrival = pointWindow(target.index, false).start;
	const initial = (Math.atan2(start.x, start.y) * 180) / Math.PI;
	const extra = (target.angle - initial - driveDegrees + 720) % 360;
	const degrees = initial + driveDegrees * drive(t) + extra * phase(t, 520, arrival - 520);
	const angle = (degrees * Math.PI) / 180;
	// Keep the separate radii through the first turn, then slide the bodies
	// out to the glyph band as the dial locks. Compensate for perspective.
	const p = phase(t, arrival * 0.48, arrival * 0.52);
	const radius = blend((Math.hypot(start.x, start.y) * distance) / (distance - start.z), glyphRadius, p);
	const z = start.z * (1 - phase(t, 80, 1450));
	const r = (radius * (distance - z)) / distance;
	return { x: r * Math.sin(angle), y: r * Math.cos(angle), z, p };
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
