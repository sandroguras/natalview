import test from 'node:test';
import assert from 'node:assert/strict';
import { filterItems, menuItems, opensMenu, placeMenu, stepItem } from './dropdown.mjs';

const group = { nodeName: 'OPTGROUP', label: 'Local sky', disabled: false, hidden: false };
const select = { nodeName: 'SELECT' };
const option = (label, extra = {}) => ({ label, parentNode: select, ...extra });

test('items keep option order, groups and disabled state', () => {
	const options = [
		option('Wheel'),
		option('Daylight', { parentNode: group }),
		option('Composite', { disabled: true }),
		option('Sectors', { parentNode: { ...group, disabled: true } })
	];
	const items = menuItems(options);
	assert.deepEqual(
		items.map((item) => item.label),
		['Wheel', 'Daylight', 'Composite', 'Sectors']
	);
	assert.deepEqual(
		items.map((item) => item.disabled),
		[false, false, true, true]
	);
	assert.equal(items[0].group, null);
	assert.equal(items[1].group, group);
	assert.equal(items[1].option, options[1]);
});

test('search ignores case and accents, needs every word and matches group headings', () => {
	const items = menuItems([
		option('São Paulo · Brazil'),
		option('Planet motion'),
		option('Daylight', { parentNode: group }),
		option('Hidden motion', { hidden: true })
	]);
	assert.deepEqual(filterItems(items, ''), [true, true, true, false]);
	assert.deepEqual(filterItems(items, 'sao'), [true, false, false, false]);
	assert.deepEqual(filterItems(items, ' MOTION planet '), [false, true, false, false]);
	assert.deepEqual(filterItems(items, 'local'), [false, false, true, false]);
	assert.deepEqual(filterItems(items, 'zzz'), [false, false, false, false]);
});

test('arrow steps skip disabled and filtered rows and stop at the ends', () => {
	const items = [{}, { disabled: true }, {}, {}, {}],
		shown = [true, true, true, false, true];
	assert.equal(stepItem(items, shown, 0, 1), 2);
	assert.equal(stepItem(items, shown, 2, 1), 4);
	assert.equal(stepItem(items, shown, 4, 1), 4);
	assert.equal(stepItem(items, shown, 4, -8), 0);
	assert.equal(stepItem(items, shown, 2, Infinity), 4);
	assert.equal(stepItem(items, shown, 2, -Infinity), 0);
	assert.equal(stepItem(items, shown, -1, 1), 0);
	assert.equal(stepItem(items, shown, -1, -1), 4);
	assert.equal(stepItem(items, [false, true, false, false, false], 0, 1), -1);
});

test('the menu opens below, flips above and stays inside the view', () => {
	const view = { left: 0, top: 0, width: 1000, height: 800 },
		size = { width: 300, height: 340 };
	assert.deepEqual(placeMenu({ left: 100, top: 60, bottom: 100 }, view, size), {
		left: 100,
		top: 106,
		width: 300,
		height: 340
	});
	assert.deepEqual(placeMenu({ left: 900, top: 700, bottom: 740 }, view, size), {
		left: 692,
		top: 354,
		width: 300,
		height: 340
	});
});

test('a short phone view with an open keyboard keeps the whole menu visible', () => {
	const view = { left: 0, top: 120, width: 320, height: 260 };
	const box = placeMenu({ left: 10, top: 230, bottom: 274 }, view, { width: 340, height: 420 });
	assert.equal(box.left, 8);
	assert.equal(box.width, 304);
	assert.equal(box.height, 220);
	assert.ok(box.top >= 128 && box.top + box.height <= 372);
});

test('opening keys follow the platform and leave shortcuts alone', () => {
	for (const key of [' ', 'Enter', 'F4']) assert.equal(opensMenu({ key }, false), true);
	assert.equal(opensMenu({ key: 'ArrowDown' }, true), true);
	assert.equal(opensMenu({ key: 'ArrowDown' }, false), false);
	assert.equal(opensMenu({ key: 'ArrowDown', altKey: true }, false), true);
	assert.equal(opensMenu({ key: 'Enter', metaKey: true }, true), false);
	assert.equal(opensMenu({ key: 'm' }, true), false);
});
