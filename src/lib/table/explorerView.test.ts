import { describe, expect, it } from 'vitest';
import { carryExplorerView, normalizeExplorerView, type ExplorerView } from './explorerView';

const view: ExplorerView = {
	mode: 2,
	zoom: 1.15,
	yaw: 61.5,
	roll: -412.25,
	span: 730,
	selected: 6,
	showNatal: false,
	dark: false
};

describe('the view of the Explorer', () => {
	it('keeps a valid view as a separate copy', () => {
		const clean = normalizeExplorerView(view);
		expect(clean).toEqual(view);
		expect(clean).not.toBe(view);
	});
	it.each([0.041666666666666664, 1, 1.25, 7, 30, 90, 365, 730, 1826, 3652, 36525])(
		'takes a span of %d days',
		(span) => {
			expect(normalizeExplorerView({ ...view, span })?.span).toBe(span);
		}
	);
	it('drops every other field', () => {
		const extra = { ...view, chart: { bd: '2000-01-01' }, birth: 2451545, minute: 2451545, fragment: '#x' };
		expect(normalizeExplorerView(extra)).toEqual(view);
	});
	it('keeps zoom and yaw within the limits of the controls', () => {
		expect(normalizeExplorerView({ ...view, zoom: 9, yaw: 85.00000000000001 })).toMatchObject({ zoom: 2, yaw: 85 });
		expect(normalizeExplorerView({ ...view, zoom: 0, yaw: -5 })).toMatchObject({ zoom: 0.55, yaw: 0 });
	});
	it('keeps a planet selected and clears anything else', () => {
		for (const selected of [-1, 0, 9])
			expect(normalizeExplorerView({ ...view, selected })?.selected).toBe(selected);
		for (const selected of [-2, 10]) expect(normalizeExplorerView({ ...view, selected })?.selected).toBe(-1);
	});
	it.each(Object.keys(view))('refuses a view without a valid %s', (key) => {
		for (const bad of [undefined, null, '1', NaN, Infinity, {}]) {
			expect(normalizeExplorerView({ ...view, [key]: bad })).toBeUndefined();
		}
	});
	it.each([{ mode: -1 }, { mode: 4 }, { mode: 1.5 }, { span: 2 }, { span: 365.5 }, { selected: 0.5 }, { dark: 1 }])(
		'refuses a value the Explorer does not offer: %j',
		(change) => {
			expect(normalizeExplorerView({ ...view, ...change })).toBeUndefined();
		}
	);
	it.each([undefined, null, 'view', 1, [], {}])('refuses anything but a view: %j', (value) => {
		expect(normalizeExplorerView(value)).toBeUndefined();
	});
});

describe('carrying the view between the tools', () => {
	it('survives the way out and back without the rest of the message', () => {
		const state = carryExplorerView({ type: 'nv-open', minute: 2451545, chart: {}, explorerView: view });
		expect(state).toEqual({ explorerView: view });
		const between = carryExplorerView(structuredClone(state));
		expect({ type: 'nv-init', ...carryExplorerView(between) }).toEqual({ type: 'nv-init', explorerView: view });
	});
	it('leaves the field out when there is no valid view', () => {
		const sources = [undefined, null, 'x', {}, { explorerView: undefined }, { explorerView: { ...view, span: 2 } }];
		for (const source of sources) expect(Object.keys(carryExplorerView(source))).toEqual([]);
	});
});
