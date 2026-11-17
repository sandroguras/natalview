import { describe, expect, it } from 'vitest';
import { fitTip, toggleTip, type TipContent } from './tip';

const view = { width: 1024, height: 844 };
const phone = { width: 390, height: 844 };
const content: TipContent = { id: 'moon', title: 'Moon in Leo', text: 'Warm.' };

describe('toggleTip', () => {
	it('opens under what was tapped, its pointer at it', () => {
		const t = toggleTip(null, content, { left: 40, top: 100, bottom: 130, width: 60 }, view)!;
		expect(t).toMatchObject({ id: 'moon', above: false, x: 40, y: 140 });
		expect(t.ax).toBe(20);
	});

	it('opens above near the bottom of the screen, more so when it has a second part', () => {
		const r = { left: 40, top: 560, bottom: 590, width: 60 };
		expect(toggleTip(null, content, r, view)!.above).toBe(false);
		const withHouse = { ...content, subs: [{ title: '2nd house', text: 'Money.' }] };
		const t = toggleTip(null, withHouse, r, view)!;
		expect(t.above).toBe(true);
		expect(t.y).toBe(550);
	});

	it('stays on screen near the right edge', () => {
		const t = toggleTip(null, content, { left: 994, top: 100, bottom: 130, width: 30 }, view)!;
		expect(t.x).toBe(view.width - 8 - 288);
		expect(t.ax).toBeLessThanOrEqual(288 - 24);
	});

	it('spans a phone screen less its margins', () => {
		expect(toggleTip(null, content, { left: 40, top: 100, bottom: 130, width: 60 }, phone)!.x).toBe(16);
	});

	it('points at the middle of a short name', () => {
		const t = toggleTip(null, content, { left: 74, top: 100, bottom: 130, width: 14 }, view)!;
		expect(t.x + t.ax + 6).toBe(74 + 7);
	});

	it('closes on a second tap on the same thing, and moves to another', () => {
		const r = { left: 40, top: 100, bottom: 130, width: 60 };
		const open = toggleTip(null, content, r, view);
		expect(toggleTip(open, content, r, view)).toBeNull();
		expect(toggleTip(open, { ...content, id: 'sun' }, r, view)?.id).toBe('sun');
	});
});

describe('fitTip', () => {
	const r = { left: 40, top: 400, bottom: 430, width: 60 };
	const below = toggleTip(null, content, r, view)!;

	it('keeps a tip that fits where it is', () => expect(fitTip(below, 300, view.height)).toBe(below));

	it('moves a tip that would run off the bottom to above what was tapped', () => {
		const low = toggleTip(null, content, { left: 40, top: 500, bottom: 530, width: 60 }, view)!;
		expect(low.above).toBe(false);
		const t = fitTip(low, 350, view.height);
		expect(t).toMatchObject({ above: true, y: 490 });
		expect(fitTip(t, 350, view.height)).toBe(t);
	});

	it('moves a tip back under when it would run off the top', () => {
		const high = toggleTip(null, { ...content, subs: [{ title: 'h', text: 't' }] }, { left: 40, top: 700, bottom: 730, width: 60 }, view)!;
		expect(high.above).toBe(true);
		expect(fitTip({ ...high, from: { top: 150, bottom: 180 } }, 300, view.height)).toMatchObject({ above: false, y: 190 });
	});

	it('stays on screen, over what was tapped and without its pointer, when taller than either side', () => {
		const mid = toggleTip(null, content, { left: 40, top: 405, bottom: 435, width: 60 }, view)!;
		const t = fitTip(mid, 500, view.height);
		expect(t).toMatchObject({ above: false, y: view.height - 8 - 500, loose: true });
		expect(fitTip(t, 500, view.height)).toBe(t);
	});
});
