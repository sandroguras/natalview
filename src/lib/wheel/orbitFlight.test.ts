import { polar } from './geometry';
import { describe, it, expect } from 'vitest';
import { distance, coast, coastSeconds, orbitFlight, skyPosition, homeTilt } from './orbitFlight';
import { glyphRadius } from './build';
import { pointWindow } from './timeline';

describe('orbital handoff', () => {
	it('brakes once and holds the launch pose', () => {
		expect(coastSeconds(0)).toBe(0);
		expect(coastSeconds(coast)).toBeCloseTo(coastSeconds(Infinity));
		expect(coastSeconds(coast) - coastSeconds(coast - 1)).toBeLessThan(0.00001);
	});
	it('travels only forward in screen space and meets each glyph at its reveal', () => {
		for (const from of [
			{ x: 0, y: 0, z: 0 },
			{ x: 12, y: 0, z: 370 },
			{ x: 0, y: 15, z: -360 },
			{ x: -330, y: 72, z: 33 }
		]) {
			for (const angle of [-179, -90, 0, 36, 90, 179]) {
				const target = { angle, index: 9 };
				const arrival = pointWindow(target.index, false).start;
				const x0 = (from.x * distance) / (distance - from.z),
					y0 = (from.y * distance) / (distance - from.z);
				const x1 = glyphRadius * Math.sin((angle * Math.PI) / 180),
					y1 = glyphRadius * Math.cos((angle * Math.PI) / 180);
				let last = -1e-7;
				for (let i = 0; i <= 50; i++) {
					const { x, y, z } = orbitFlight(from, target, coast + ((arrival - coast) * i) / 50);
					const dot =
						((x * distance) / (distance - z) - x0) * (x1 - x0) +
						((y * distance) / (distance - z) - y0) * (y1 - y0);
					expect(dot).toBeGreaterThanOrEqual(last);
					last = dot;
				}
				const end = orbitFlight(from, target, arrival);
				expect(end.x).toBeCloseTo(x1);
				expect(end.y).toBeCloseTo(y1);
				expect(end.z).toBeCloseTo(0);
			}
		}
	});
});

describe('current sky', () => {
	it('keeps planets on their own tilted track and aligned with the same zodiac as the chart', () => {
		for (const tilt of [homeTilt(0), homeTilt(5), homeTilt(16)]) {
			const n = { x: 0, y: -Math.sin(tilt), z: Math.cos(tilt) };
			for (const lon of [0, 30, 77.2, 90, 180, 270, 359.9]) {
				const { x, y, z } = skyPosition(lon, 380, n);
				expect(Math.hypot(x, y, z)).toBeCloseTo(380);
				expect(y * n.y + z * n.z).toBeCloseTo(0);
				const [sx, sy] = polar(lon, 1, 0);
				expect(x / Math.hypot(x, y)).toBeCloseTo(sx - 500);
				expect(y / Math.hypot(x, y)).toBeCloseTo(500 - sy);
			}
		}
	});
});
