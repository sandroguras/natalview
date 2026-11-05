import { describe, expect, it } from 'vitest';
import { aspectWindow, pointWindow, TIMELINE, totalDuration } from './timeline';

describe('timeline', () => {
	it('starts the first planet at PLANETS_START', () => expect(pointWindow(0, false).start).toBe(1550));
	it('staggers planets by PLANET_GAP', () => expect(pointWindow(3, false).start).toBe(1550 + 3 * TIMELINE.PLANET_GAP));
	it('lands the angles after the last planet', () => expect(pointWindow(15, true).start).toBeGreaterThan(pointWindow(14, false).start));
	it('keeps a full cast between 4.5 and 6.5 seconds', () => {
		const t = totalDuration(17, 20);
		expect(t).toBeGreaterThanOrEqual(4500);
		expect(t).toBeLessThanOrEqual(6500);
	});
	it('starts aspects after every planet has started', () => expect(aspectWindow(0, 20, 17).start).toBeGreaterThan(pointWindow(14, false).start));
	it('ends the last aspect before the total duration', () => {
		const w = aspectWindow(19, 20, 17);
		expect(w.start + w.dur).toBeLessThanOrEqual(totalDuration(17, 20));
	});
});
