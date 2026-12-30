import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trace10 } from './vector.mjs';

const STATE = {
	fillStyle: '#000000',
	strokeStyle: '#000000',
	globalAlpha: 1,
	globalCompositeOperation: 'source-over',
	lineWidth: 1,
	lineCap: 'butt',
	lineJoin: 'miter',
	miterLimit: 10,
	lineDashOffset: 0,
	font: '10px sans-serif',
	textAlign: 'start',
	textBaseline: 'alphabetic',
	direction: 'ltr',
	shadowBlur: 0,
	shadowColor: 'transparent'
};

/** A small canvas stand-in. The private field throws if a call arrives on the proxy instead of the real context. */
class FakeContext {
	#matrix = [1, 0, 0, 1, 0, 0];
	#dash = [];
	#stack = [];
	calls = [];

	constructor() {
		Object.assign(this, STATE);
	}
	save() {
		const state = Object.fromEntries(Object.keys(STATE).map((key) => [key, this[key]]));
		this.#stack.push({ state, matrix: this.#matrix, dash: this.#dash });
	}
	restore() {
		const saved = this.#stack.pop();
		if (!saved) return;
		Object.assign(this, saved.state);
		this.#matrix = saved.matrix;
		this.#dash = saved.dash;
	}
	getTransform() {
		const [a, b, c, d, e, f] = this.#matrix;
		return { a, b, c, d, e, f };
	}
	setTransform(...m) {
		this.#matrix = m;
	}
	transform(a, b, c, d, e, f) {
		const m = this.#matrix;
		this.#matrix = [
			m[0] * a + m[2] * b,
			m[1] * a + m[3] * b,
			m[0] * c + m[2] * d,
			m[1] * c + m[3] * d,
			m[0] * e + m[2] * f + m[4],
			m[1] * e + m[3] * f + m[5]
		];
	}
	translate(x, y) {
		this.transform(1, 0, 0, 1, x, y);
	}
	scale(x, y) {
		this.transform(x, 0, 0, y, 0, 0);
	}
	rotate(a) {
		this.transform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0);
	}
	setLineDash(dash) {
		this.#dash = dash;
	}
	getLineDash() {
		return this.#dash;
	}
	measureText(text) {
		return { width: text.length * 10, actualBoundingBoxAscent: this.textBaseline === 'middle' ? 4 : 7 };
	}
	createLinearGradient() {
		return { native: [], addColorStop: FakeContext.addColorStop };
	}
	createRadialGradient() {
		return this.createLinearGradient();
	}
	static addColorStop(...stop) {
		this.native.push(stop);
	}
}
for (const name of [
	...['beginPath', 'closePath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'rect', 'roundRect'],
	...['arc', 'ellipse', 'arcTo', 'fill', 'stroke', 'clip', 'fillRect', 'strokeRect', 'clearRect'],
	...['fillText', 'strokeText', 'drawImage']
])
	FakeContext.prototype[name] = function (...args) {
		this.calls.push([name, ...args]);
	};

class FakePath2D {
	calls = [];
}
for (const name of ['moveTo', 'lineTo', 'closePath', 'rect', 'arc', 'ellipse', 'addPath'])
	FakePath2D.prototype[name] = function (...args) {
		this.calls.push([name, ...args]);
	};

function start(width = 100, height = 80) {
	const real = new FakeContext();
	return { real, ...trace10(real, width, height) };
}
const elements = (svg, tag) => svg.match(new RegExp(`<${tag}[ >][^>]*>`, 'g')) ?? [];
const attribute = (element, name) => new RegExp(` ${name}="([^"]*)"`).exec(element)?.[1];

test('forwards calls and values to the real canvas and records a line', () => {
	const { real, ctx, svg } = start();
	ctx.beginPath();
	ctx.moveTo(1, 2);
	ctx.lineTo(30.12345, 40);
	ctx.strokeStyle = '#ff000080';
	ctx.lineWidth = 2.5;
	ctx.lineCap = 'round';
	ctx.setLineDash([3, 1]);
	ctx.stroke();
	assert.deepEqual(real.calls, [['beginPath'], ['moveTo', 1, 2], ['lineTo', 30.12345, 40], ['stroke']]);
	assert.equal(real.lineWidth, 2.5);
	const [path] = elements(svg(), 'path');
	assert.equal(attribute(path, 'd'), 'M1 2L30.123 40');
	assert.equal(attribute(path, 'stroke'), '#ff0000');
	assert.equal(attribute(path, 'stroke-opacity'), '0.502');
	assert.equal(attribute(path, 'stroke-width'), '2.5');
	assert.equal(attribute(path, 'stroke-linecap'), 'round');
	assert.equal(attribute(path, 'stroke-dasharray'), '3 1');
	assert.equal(attribute(path, 'fill'), 'none');
});

test('writes a sized standalone document', () => {
	const { svg } = start(320, 200.5);
	assert.equal(
		svg(),
		'<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200.5" viewBox="0 0 320 200.5"></svg>'
	);
	assert.throws(() => trace10(new FakeContext(), 0, 10), RangeError);
	assert.throws(() => trace10(new FakeContext(), 10, NaN), RangeError);
});

test('restores style and transform, and combines alpha', () => {
	const { ctx, svg } = start();
	ctx.fillStyle = 'rgba(0, 128, 255, 0.5)';
	ctx.save();
	ctx.translate(10, 20);
	ctx.scale(2, 1);
	ctx.globalAlpha = 0.5;
	ctx.fillRect(0, 0, 5, 5);
	ctx.restore();
	ctx.fillRect(0, 0, 5, 5);
	const [inner, outer] = elements(svg(), 'path');
	assert.equal(attribute(inner, 'transform'), 'matrix(2 0 0 1 10 20)');
	assert.equal(attribute(inner, 'd'), 'M0 0L5 0L5 5L0 5Z');
	assert.equal(attribute(inner, 'fill-opacity'), '0.25');
	assert.equal(attribute(outer, 'transform'), undefined);
	assert.equal(attribute(outer, 'fill'), '#0080ff');
	assert.equal(attribute(outer, 'fill-opacity'), '0.5');
});

test('keeps points where they were added when the transform changes before painting', () => {
	const { ctx, svg } = start();
	ctx.beginPath();
	ctx.moveTo(10, 10);
	ctx.translate(20, 0);
	ctx.lineTo(10, 10);
	ctx.scale(2, 2);
	ctx.stroke();
	const [path] = elements(svg(), 'path');
	assert.equal(attribute(path, 'transform'), 'matrix(2 0 0 2 20 0)');
	assert.equal(attribute(path, 'd'), 'M-5 5L5 5');
});

test('treats the starting pixel-ratio transform as the unit', () => {
	const real = new FakeContext();
	real.setTransform(2, 0, 0, 2, 0, 0);
	const { ctx, svg } = trace10(real, 100, 80);
	ctx.setTransform(2, 0, 0, 2, 0, 0);
	ctx.fillRect(1, 1, 2, 2);
	assert.equal(attribute(elements(svg(), 'path')[0], 'transform'), undefined);
});

test('draws full circles, and arcs in both directions', () => {
	const { ctx, svg } = start();
	const arc = (...args) => {
		ctx.beginPath();
		ctx.arc(0, 0, 10, ...args);
		ctx.fill();
	};
	arc(0, Math.PI * 2);
	arc(0, Math.PI / 2);
	arc(0, Math.PI / 2, true);
	const [circle, quarter, reverse] = elements(svg(), 'path').map((el) => attribute(el, 'd'));
	assert.equal(circle.match(/C/g).length, 4);
	assert.ok(circle.startsWith('M10 0C') && circle.endsWith(' 10 0'), circle);
	assert.equal(quarter, 'M10 0C10 5.523 5.523 10 0 10');
	assert.equal(reverse.match(/C/g).length, 3);
	assert.ok(reverse.startsWith('M10 0C10 -5.523') && reverse.endsWith(' 0 10'), reverse);
});

test('rounds corners with arcTo and roundRect', () => {
	const { ctx, svg } = start();
	ctx.beginPath();
	ctx.moveTo(0, 0);
	ctx.arcTo(20, 0, 20, 20, 10);
	ctx.stroke();
	ctx.beginPath();
	ctx.roundRect(0, 0, 40, 20, 50);
	ctx.fill();
	const [corner, box] = elements(svg(), 'path').map((el) => attribute(el, 'd'));
	assert.equal(corner, 'M0 0L10 0C15.523 0 20 4.477 20 10');
	assert.ok(box.startsWith('M10 0L30 0C35.523 0 40 4.477 40 10'), box);
	assert.ok(box.endsWith('Z'), box);
});

test('ignores non-finite path points and starts a path without moveTo', () => {
	const { ctx, svg } = start();
	ctx.beginPath();
	ctx.lineTo(NaN, 4);
	ctx.lineTo(1, 1);
	ctx.lineTo(5, 5);
	ctx.stroke();
	assert.equal(attribute(elements(svg(), 'path')[0], 'd'), 'M1 1L5 5');
});

test('writes escaped text with font, anchor and an alphabetic baseline', () => {
	const { real, ctx, svg } = start();
	ctx.font = 'bold 12.5px "Apple Symbols", sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillStyle = '#abc';
	ctx.fillText('A <&>   "b"\u0000', 10, 20);
	assert.equal(real.textBaseline, 'middle');
	const result = svg(),
		[text] = elements(result, 'text');
	assert.ok(result.includes('>A &lt;&amp;&gt;   &quot;b&quot;</text>'), result);
	assert.equal(attribute(text, 'x'), '10');
	assert.equal(attribute(text, 'y'), '23');
	assert.equal(attribute(text, 'font-family'), '&quot;Apple Symbols&quot;, sans-serif');
	assert.equal(attribute(text, 'font-size'), '12.5');
	assert.equal(attribute(text, 'font-weight'), 'bold');
	assert.equal(attribute(text, 'text-anchor'), 'middle');
	assert.equal(attribute(text, 'fill'), '#aabbcc');
	assert.equal(attribute(text, 'xml:space'), 'preserve');
});

test('squeezes text only when it is wider than its limit', () => {
	const { ctx, svg } = start();
	ctx.fillText('abcd', 0, 0, 30);
	ctx.strokeText('ab', 0, 0, 30);
	const [wide, narrow] = elements(svg(), 'text');
	assert.equal(attribute(wide, 'textLength'), '30');
	assert.equal(attribute(narrow, 'textLength'), undefined);
	assert.equal(attribute(narrow, 'stroke'), '#000000');
});

test('nests clips and drops them on restore', () => {
	const { ctx, svg } = start();
	ctx.save();
	for (const size of [50, 20]) {
		ctx.beginPath();
		ctx.rect(0, 0, size, size);
		ctx.clip('evenodd');
	}
	ctx.fillRect(0, 0, 9, 9);
	ctx.restore();
	ctx.fillRect(0, 0, 8, 8);
	const result = svg(),
		[first, second] = elements(result, 'clipPath');
	assert.equal(attribute(first, 'clip-path'), undefined);
	assert.equal(attribute(second, 'clip-path'), 'url(#trace10-clip-1)');
	assert.match(result, /<g clip-path="url\(#trace10-clip-2\)"><path d="M0 0L9 0[^>]*><\/g><path d="M0 0L8 0/);
	assert.match(result, /clip-rule="evenodd"/);
});

test('flattens gradients, drops ones that fade out, and ignores shadows', () => {
	const { real, ctx, svg, skipped } = start();
	const shade = ctx.createLinearGradient(0, 0, 1, 1);
	shade.addColorStop(0, '#000000');
	shade.addColorStop(1, '#646464');
	ctx.fillStyle = shade;
	ctx.shadowBlur = 20;
	ctx.fillRect(0, 0, 5, 5);
	const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, 5);
	halo.addColorStop(0, '#ff000068');
	halo.addColorStop(1, '#ff000000');
	ctx.fillStyle = halo;
	ctx.fillRect(0, 0, 5, 5);
	assert.equal(shade.native.length, 2);
	assert.equal(real.calls.length, 2);
	const paths = elements(svg(), 'path');
	assert.equal(paths.length, 1);
	assert.equal(attribute(paths[0], 'fill'), '#323232');
	assert.deepEqual(skipped(), []);
});

test('a full clear removes earlier drawing, and unsupported calls are listed', () => {
	const { ctx, svg, skipped } = start();
	ctx.drawImage({}, 0, 0);
	ctx.fillRect(0, 0, 5, 5);
	ctx.clearRect(0, 0, 100, 80);
	assert.deepEqual(skipped(), []);
	ctx.fillRect(0, 0, 6, 6);
	ctx.clearRect(0, 0, 10, 10);
	ctx.drawImage({}, 0, 0);
	assert.deepEqual(skipped(), ['partial clearRect', 'drawImage']);
	const paths = elements(svg(), 'path');
	assert.equal(paths.length, 1);
	assert.match(paths[0], /M0 0L6 0/);
});

function useFakePath2D(t) {
	const previous = globalThis.Path2D;
	t.after(() => {
		if (previous) globalThis.Path2D = previous;
		else delete globalThis.Path2D;
	});
	globalThis.Path2D = FakePath2D;
}

test('records Path2D objects made while tracing and restores the global afterwards', (t) => {
	useFakePath2D(t);
	const early = new Path2D();
	const { ctx, svg, skipped } = start();
	const outer = new Path2D(),
		inner = new Path2D();
	outer.rect(0, 0, 20, 20);
	inner.rect(5, 5, 5, 5);
	outer.addPath(inner, { e: 1 });
	assert.ok(outer instanceof FakePath2D);
	assert.equal(outer.calls.length, 2);
	ctx.translate(3, 4);
	ctx.fill(outer, 'evenodd');
	ctx.stroke(new Path2D(inner));
	assert.deepEqual(skipped(), []);
	ctx.fill(early);
	assert.deepEqual(skipped(), ['Path2D']);
	const [band, copy, ...rest] = elements(svg(), 'path');
	assert.equal(rest.length, 0);
	assert.equal(attribute(band, 'd'), 'M0 0L20 0L20 20L0 20ZM6 5L11 5L11 10L6 10Z');
	assert.equal(attribute(band, 'fill-rule'), 'evenodd');
	assert.equal(attribute(band, 'transform'), 'matrix(1 0 0 1 3 4)');
	assert.equal(attribute(copy, 'd'), 'M5 5L10 5L10 10L5 10Z');
	assert.equal(globalThis.Path2D, FakePath2D);
});

test('adds a path to itself once', (t) => {
	useFakePath2D(t);
	const { ctx, svg } = start();
	const path = new Path2D();
	path.rect(0, 0, 5, 5);
	path.addPath(path, { e: 10 });
	ctx.fill(path);
	assert.equal(attribute(elements(svg(), 'path')[0], 'd'), 'M0 0L5 0L5 5L0 5ZM10 0L15 0L15 5L10 5Z');
});

test('restores Path2D at once when an interrupted drawing is released in finally', (t) => {
	useFakePath2D(t);
	const { ctx, release } = start();
	assert.throws(() => {
		try {
			ctx.fill(new Path2D());
			throw new Error('interrupted');
		} finally {
			release();
		}
	}, /interrupted/);
	assert.equal(globalThis.Path2D, FakePath2D);
});

test('restores Path2D after an interrupted drawing that is never released', async (t) => {
	useFakePath2D(t);
	assert.throws(() => {
		const { ctx } = start();
		assert.notEqual(globalThis.Path2D, FakePath2D);
		ctx.fill(new Path2D());
		throw new Error('interrupted');
	}, /interrupted/);
	await null;
	assert.equal(globalThis.Path2D, FakePath2D);
	// A later trace still records and cleans up normally.
	const { ctx, svg } = start();
	const path = new Path2D();
	path.rect(0, 0, 5, 5);
	ctx.fill(path);
	assert.equal(elements(svg(), 'path').length, 1);
	assert.equal(globalThis.Path2D, FakePath2D);
});

test('keeps recording for overlapping traces until the last one ends', async (t) => {
	useFakePath2D(t);
	for (const order of [
		[0, 1],
		[1, 0]
	]) {
		const traces = [start(), start()],
			[ended, running] = order.map((i) => traces[i]);
		ended.release();
		ended.release();
		ended.svg();
		assert.notEqual(globalThis.Path2D, FakePath2D);
		const path = new Path2D();
		path.rect(0, 0, 5, 5);
		running.ctx.fill(path);
		assert.deepEqual(running.skipped(), []);
		assert.equal(elements(running.svg(), 'path').length, 1);
		assert.equal(globalThis.Path2D, FakePath2D);
	}
	// One trace is abandoned while the other finishes.
	start();
	start().svg();
	assert.notEqual(globalThis.Path2D, FakePath2D);
	await null;
	assert.equal(globalThis.Path2D, FakePath2D);
});
