import { polar } from './geometry';
import { describe, it, expect } from 'vitest';
import { distance, earthSpin, coast, coastSeconds, orbitFlight, skyPosition, homeTilt } from './orbitFlight';
import { glyphRadius } from './build';
import { pointWindow } from './timeline';

describe('orbital handoff', () => {
	it('rewinds exactly twice from the current idle orientation and stops when the dials settle', () => {
		const idle = 17;
		expect(earthSpin(idle, 0)).toBeCloseTo(-1.75 + 0.12 * idle);
		expect(earthSpin(idle, 0) - earthSpin(idle, 2920)).toBeCloseTo(4 * Math.PI, 10);
		for (let t = 50; t <= 2900; t += 50) expect(earthSpin(idle, t)).toBeLessThan(earthSpin(idle, t - 50));
		expect(earthSpin(idle, 2920)).toEqual(earthSpin(idle, Infinity));
	});
	it('brakes once and holds the launch pose', () => {
		expect(coastSeconds(0)).toBe(0);
		expect(coastSeconds(coast)).toBeCloseTo(coastSeconds(Infinity));
		expect(coastSeconds(coast) - coastSeconds(coast - 1)).toBeLessThan(0.00001);
	});
	it('turns clockwise around Earth without cutting across it, then stops at the glyph', () => {
		for (const start of [-179, -90, 0, 99, 179]) {
			const from = skyPosition(start, 130, { x: 0, y: -0.2, z: 1 });
			const radius = (Math.hypot(from.x, from.y) * distance) / (distance - from.z);
			for (const angle of [-179, -90, 0, 36, 90, 179]) {
				const target = { angle, index: angle > 0 ? 9 : 0 };
				const arrival = pointWindow(target.index, false).start;
				let last = Math.atan2(from.x, from.y);
				let travel = 0;
				for (let i = 1; i <= 100; i++) {
					const { x, y, z } = orbitFlight(from, target, (arrival * i) / 100);
					const now = Math.atan2(x, y);
					const delta = Math.atan2(Math.sin(now - last), Math.cos(now - last));
					expect(delta).toBeGreaterThanOrEqual(-1e-10);
					expect((Math.hypot(x, y) * distance) / (distance - z)).toBeGreaterThanOrEqual(radius - 1e-8);
					travel += delta;
					last = now;
				}
				expect(travel).toBeGreaterThan(Math.PI / 2);
				const end = orbitFlight(from, target, arrival);
				expect(end.x).toBeCloseTo(glyphRadius * Math.sin((angle * Math.PI) / 180));
				expect(end.y).toBeCloseTo(glyphRadius * Math.cos((angle * Math.PI) / 180));
				expect(end.z).toBeCloseTo(0);
				expect(orbitFlight(from, target, arrival + 500)).toEqual(end);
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
