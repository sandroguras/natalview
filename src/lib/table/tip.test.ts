import { describe, expect, it } from 'vitest';
import { toggleTip, type TipContent } from './tip';

const view = { width: 390, height: 844 };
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
		const t = toggleTip(null, content, { left: 360, top: 100, bottom: 130, width: 30 }, view)!;
		expect(t.x).toBe(view.width - 8 - 288);
		expect(t.ax).toBeLessThanOrEqual(288 - 24);
	});

	it('closes on a second tap on the same thing, and moves to another', () => {
		const r = { left: 40, top: 100, bottom: 130, width: 60 };
		const open = toggleTip(null, content, r, view);
		expect(toggleTip(open, content, r, view)).toBeNull();
		expect(toggleTip(open, { ...content, id: 'sun' }, r, view)?.id).toBe('sun');
	});
});
