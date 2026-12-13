import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { keepShape, placeAfter, readShape, ROOM_ATTR, ROOM_VAR, type PageShape } from './readingPlace';

const memory = () => {
	const kept = new Map<string, string>();
	return {
		getItem: (k: string) => kept.get(k) ?? null,
		setItem: (k: string, v: string) => void kept.set(k, v)
	};
};
const shape: PageShape = { height: 4377, tops: { data: 1530, learn: 3268 } };

describe('the page as it was left', () => {
	it('is kept by address', () => {
		const storage = memory();
		keepShape('/#1991-11-05_0620_lisbon-2267057', shape, storage);
		expect(readShape('/#1991-11-05_0620_lisbon-2267057', storage)).toEqual(shape);
		expect(readShape('/vedic/#1991-11-05_0620_lisbon-2267057', storage)).toBeNull();
	});

	it('keeps the latest shape of an address, and only the latest few addresses', () => {
		const storage = memory();
		keepShape('/#a', shape, storage);
		for (let i = 0; i < 29; i++) keepShape(`/#${i}x`, shape, storage);
		keepShape('/#a', { ...shape, height: 5000 }, storage);
		keepShape('/#last', shape, storage);
		expect(readShape('/#a', storage)?.height).toBe(5000);
		expect(readShape('/#0x', storage)).toBeNull();
		expect(readShape('/#1x', storage)).toEqual(shape);
	});

	it('survives blocked storage and foreign values', () => {
		const blocked = {
			getItem: () => {
				throw new Error('blocked');
			},
			setItem: () => {
				throw new Error('blocked');
			}
		};
		expect(() => keepShape('/#a', shape, blocked)).not.toThrow();
		expect(readShape('/#a', blocked)).toBeNull();
		for (const value of ['nonsense', 'null', '[]', '{"/#a":{"height":"tall"}}', '{"/#a":{"height":900}}']) {
			const storage = memory();
			storage.setItem('natal-places', value);
			expect(readShape('/#a', storage)).toBeNull();
			keepShape('/#a', shape, storage);
			expect(readShape('/#a', storage)).toEqual(shape);
		}
	});
});

describe('placeAfter', () => {
	const now = { data: 1230, learn: 2968 };
	it('stays where it is when nothing moved', () => {
		expect(placeAfter(1800, shape.tops, shape.tops, 844)).toBe(1800);
	});
	it('follows the tables when the part above them is shorter now (the sky was on, a drawer was open)', () => {
		expect(placeAfter(1800, shape.tops, now, 844)).toBe(1500);
	});
	it('counts the tables as read once they fill most of the window', () => {
		expect(placeAfter(1300, shape.tops, now, 844)).toBe(1000);
		expect(placeAfter(1200, shape.tops, now, 844)).toBe(1200);
	});
	it('follows the questions when the tables have another height', () => {
		expect(placeAfter(3400, shape.tops, { data: 1530, learn: 2800 }, 844)).toBe(2932);
	});
	it('leaves the top of the page alone', () => {
		expect(placeAfter(0, shape.tops, now, 844)).toBe(0);
	});
	it('keeps the place when the part being read is not there now', () => {
		expect(placeAfter(1800, shape.tops, { learn: 1500 }, 844)).toBe(1800);
	});
});

describe('the script in app.html', () => {
	const html = readFileSync('src/app.html', 'utf8');
	const script = /<script>([\s\S]*?)<\/script>/.exec(html)![1];
	/** Runs the page's first script on an address, with this tab's storage; returns what it put on <html>. */
	function open(address: string, storage: ReturnType<typeof memory>, type = 'reload') {
		const attrs: string[] = [];
		const timers: (() => void)[] = [];
		const vars: Record<string, string> = {};
		const [pathname, hash] = address.split(/(?=#)/);
		const window = {};
		runInNewContext(script, {
			window,
			location: { pathname, hash: hash ?? '' },
			localStorage: { getItem: () => null },
			sessionStorage: { ...storage, removeItem: () => {} },
			matchMedia: () => ({ matches: false }),
			addEventListener: () => {},
			setTimeout: (run: () => void) => timers.push(run),
			performance: { getEntriesByType: () => [{ type }] },
			document: {
				documentElement: {
					dataset: {},
					classList: { add() {}, remove() {} },
					setAttribute: (name: string) => attrs.push(name),
					removeAttribute: (name: string) => attrs.splice(attrs.indexOf(name), 1),
					style: { setProperty: (name: string, value: string) => (vars[name] = value) }
				}
			}
		});
		return { attrs, vars, timers };
	}
	const link = '/#1991-11-05_0620_lisbon-2267057';

	it('makes a page with a chart link as tall as it was left, after a reload or Back', () => {
		const storage = memory();
		keepShape(link, shape, storage);
		for (const type of ['reload', 'back_forward']) {
			const page = open(link, storage, type);
			expect(page.attrs).toContain(ROOM_ATTR);
			expect(page.vars[ROOM_VAR]).toBe('4377px');
		}
	});
	it('holds nothing for a link read before and opened afresh (Match from the Vedic page goes to its form)', () => {
		const storage = memory();
		keepShape(link, shape, storage);
		const page = open(link, storage, 'navigate');
		expect(page.attrs).not.toContain(ROOM_ATTR);
		expect(page.vars).toEqual({});
	});
	it('lets the room go by itself if the page never gets to it', () => {
		const storage = memory();
		keepShape(link, shape, storage);
		const page = open(link, storage);
		page.timers.forEach((run) => run());
		expect(page.attrs).not.toContain(ROOM_ATTR);
	});
	it('leaves a link opened for the first time, and a page without one, as they are', () => {
		const storage = memory();
		keepShape(link, shape, storage);
		for (const address of ['/#1985-03-10_0915_lisbon-2267057', '/vedic/#1991-11-05_0620_lisbon-2267057', '/']) {
			const page = open(address, storage);
			expect(page.attrs).not.toContain(ROOM_ATTR);
			expect(page.vars).toEqual({});
		}
	});
});
