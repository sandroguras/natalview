// Records what a chart draws on a 2D canvas and returns it as SVG.
//
//   const trace = trace10(ctx, W, H);
//   drawScene(sky, colors, { c: trace.ctx, ... });
//   const text = trace.svg();
//
// Every call still reaches the real canvas. Style, transform and font values are read back from it when something is
// painted, so invalid values and save/restore behave exactly as the canvas does.
//
// Width and height are in the units in force when tracing starts: apply the pixel-ratio transform first, then trace
// with CSS sizes. Path2D objects cannot be read back, so the global Path2D is replaced by a recording subclass while
// tracing. Create paths after trace10() and draw synchronously: the original returns at svg() or release(), and at the
// latest in a microtask once the running code ends or awaits, even if drawing throws. Call release() in a finally
// block to put it back sooner. Paths created after that are listed by skipped().
// Shadows and filters are ignored. A gradient becomes its average color, or nothing if it fades out completely.
// skipped() lists anything else the SVG could not represent, such as images.

const IDENTITY = [1, 0, 0, 1, 0, 0];
const TURN = Math.PI * 2;
const PATH_METHODS = [
	'moveTo',
	'lineTo',
	'quadraticCurveTo',
	'bezierCurveTo',
	'closePath',
	'rect',
	'roundRect',
	'arc',
	'ellipse',
	'arcTo'
];
const TRANSFORM_METHODS = ['setTransform', 'resetTransform', 'transform', 'translate', 'rotate', 'scale'];
const GRADIENT_METHODS = ['createLinearGradient', 'createRadialGradient', 'createConicGradient'];

const toMatrix = (m) => [m.a ?? 1, m.b ?? 0, m.c ?? 0, m.d ?? 1, m.e ?? 0, m.f ?? 0];
const apply = ([a, b, c, d, e, f], [x, y]) => [a * x + c * y + e, b * x + d * y + f];
const multiply = (m, [a, b, c, d, e, f]) => [
	m[0] * a + m[2] * b,
	m[1] * a + m[3] * b,
	m[0] * c + m[2] * d,
	m[1] * c + m[3] * d,
	...apply(m, [e, f])
];
function invert([a, b, c, d, e, f]) {
	const det = a * d - b * c;
	if (!det || !Number.isFinite(det)) return null;
	return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
}

const num = (n, digits = 3) => String(+n.toFixed(digits));
const escapeXml = (s) =>
	String(s)
		.replace(/\s/g, ' ')
		// Characters that XML 1.0 forbids, including unpaired surrogates.
		.replace(/[^ -\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
const attributes = (values) =>
	Object.entries(values)
		.filter(([, value]) => value !== undefined && value !== null)
		.map(([key, value]) => ` ${key}="${escapeXml(value)}"`)
		.join('');

/** Path commands with points already mapped through the transform that was active when they were added. */
class Shape {
	ops = [];
	last = null;
	start = null;
	unreadable = false;

	constructor(matrix = () => IDENTITY) {
		this.matrix = matrix;
	}

	record(name, args) {
		const values = args.map((v) => (typeof v === 'object' || typeof v === 'boolean' ? v : Number(v)));
		// The canvas silently ignores path calls with a non-finite number.
		if (values.some((v) => typeof v === 'number' && !Number.isFinite(v))) return;
		this[name](...values);
	}

	add(letter, ...points) {
		const mapped = points.map((p) => apply(this.matrix(), p));
		this.ops.push([letter, mapped]);
		this.last = mapped.at(-1);
		if (letter === 'M') this.start = this.last;
	}

	moveTo(x, y) {
		this.add('M', [x, y]);
	}

	lineTo(x, y) {
		this.add(this.last ? 'L' : 'M', [x, y]);
	}

	quadraticCurveTo(x1, y1, x, y) {
		if (!this.last) this.moveTo(x1, y1);
		this.add('Q', [x1, y1], [x, y]);
	}

	bezierCurveTo(x1, y1, x2, y2, x, y) {
		if (!this.last) this.moveTo(x1, y1);
		this.add('C', [x1, y1], [x2, y2], [x, y]);
	}

	closePath() {
		if (!this.last) return;
		this.ops.push(['Z', []]);
		this.last = this.start;
	}

	rect(x, y, w, h) {
		this.moveTo(x, y);
		this.lineTo(x + w, y);
		this.lineTo(x + w, y + h);
		this.lineTo(x, y + h);
		this.closePath();
	}

	roundRect(x, y, w, h, radii = 0) {
		const list = (Array.isArray(radii) ? radii : [radii]).map((r) =>
			r !== null && typeof r === 'object' ? { x: r.x ?? 0, y: r.y ?? 0 } : { x: Number(r), y: Number(r) }
		);
		if (list.some((r) => !Number.isFinite(r.x) || !Number.isFinite(r.y))) return;
		const [tl, tr = tl, br = tl, bl = tr] = list;
		const fit = (length, sum) => (sum > Math.abs(length) ? Math.abs(length) / sum : 1);
		const scale = Math.min(fit(w, tl.x + tr.x), fit(w, bl.x + br.x), fit(h, tl.y + bl.y), fit(h, tr.y + br.y));
		// Negative sizes mirror the rectangle, so radii point inwards along each side's direction.
		const sx = scale * (w < 0 ? -1 : 1),
			sy = scale * (h < 0 ? -1 : 1),
			right = x + w,
			bottom = y + h,
			k = (4 / 3) * Math.tan(Math.PI / 8);
		const corner = (px, py, cx, cy, qx, qy) => {
			this.lineTo(px, py);
			if (px === qx && py === qy) return;
			this.bezierCurveTo(px + (cx - px) * k, py + (cy - py) * k, qx + (cx - qx) * k, qy + (cy - qy) * k, qx, qy);
		};
		this.moveTo(x + tl.x * sx, y);
		corner(right - tr.x * sx, y, right, y, right, y + tr.y * sy);
		corner(right, bottom - br.y * sy, right, bottom, right - br.x * sx, bottom);
		corner(x + bl.x * sx, bottom, x, bottom, x, bottom - bl.y * sy);
		corner(x, y + tl.y * sy, x, y, x + tl.x * sx, y);
		this.closePath();
		this.moveTo(x, y);
	}

	arc(x, y, r, from, to, reverse = false) {
		this.ellipse(x, y, r, r, 0, from, to, reverse);
	}

	ellipse(x, y, rx, ry, rotation, from, to, reverse = false) {
		const direction = reverse ? -1 : 1,
			distance = (to - from) * direction;
		const sweep = direction * (distance >= TURN ? TURN : ((distance % TURN) + TURN) % TURN);
		const cos = Math.cos(rotation),
			sin = Math.sin(rotation);
		const place = (u, v) => [x + u * cos - v * sin, y + u * sin + v * cos];
		this.lineTo(...place(rx * Math.cos(from), ry * Math.sin(from)));
		if (!sweep) return;
		// Cubic curves survive any later transform. Eighth turns keep large rings accurate to well under 0.01px.
		const part = Math.max(rx, ry) > 40 ? Math.PI / 4 : Math.PI / 2,
			count = Math.max(1, Math.ceil(Math.abs(sweep) / part - 1e-9)),
			step = sweep / count,
			k = (4 / 3) * Math.tan(step / 4);
		for (let i = 0; i < count; i++) {
			const a = from + i * step,
				b = a + step;
			this.add(
				'C',
				place(rx * (Math.cos(a) - k * Math.sin(a)), ry * (Math.sin(a) + k * Math.cos(a))),
				place(rx * (Math.cos(b) + k * Math.sin(b)), ry * (Math.sin(b) - k * Math.cos(b))),
				place(rx * Math.cos(b), ry * Math.sin(b))
			);
		}
	}

	arcTo(x1, y1, x2, y2, r) {
		if (!this.last) return this.moveTo(x1, y1);
		const inverse = invert(this.matrix());
		if (!inverse) return;
		const [x0, y0] = apply(inverse, this.last);
		const before = Math.hypot(x0 - x1, y0 - y1),
			after = Math.hypot(x2 - x1, y2 - y1);
		if (!before || !after || !r) return this.lineTo(x1, y1);
		const ux = (x0 - x1) / before,
			uy = (y0 - y1) / before,
			vx = (x2 - x1) / after,
			vy = (y2 - y1) / after,
			cross = ux * vy - uy * vx;
		if (Math.abs(cross) < 1e-9) return this.lineTo(x1, y1);
		const half = Math.atan2(Math.abs(cross), ux * vx + uy * vy) / 2,
			along = r / Math.tan(half),
			reach = r / Math.sin(half) / Math.hypot(ux + vx, uy + vy),
			cx = x1 + (ux + vx) * reach,
			cy = y1 + (uy + vy) * reach;
		this.arc(
			cx,
			cy,
			r,
			Math.atan2(y1 + uy * along - cy, x1 + ux * along - cx),
			Math.atan2(y1 + vy * along - cy, x1 + vx * along - cx),
			cross > 0
		);
	}

	append(other, matrix) {
		if (!other || other.unreadable) this.unreadable = true;
		if (!other) return;
		const map = (p) => p && apply(matrix, p);
		// Copied first, because a path can be added to itself.
		for (const [letter, points] of [...other.ops]) this.ops.push([letter, points.map(map)]);
		if (other.last) {
			this.last = map(other.last);
			this.start = map(other.start);
		}
	}

	data(matrix = IDENTITY) {
		const end = this.ops.findLastIndex(([letter]) => letter !== 'M') + 1;
		return this.ops
			.slice(0, end)
			.map(
				([letter, points]) =>
					letter +
					points
						.flatMap((p) => apply(matrix, p))
						.map((n) => num(n))
						.join(' ')
			)
			.join('');
	}
}

const shapes = new WeakMap();
let originalPath2D = null,
	recordingPath2D = null,
	activeTraces = 0;

function recordPaths() {
	if (activeTraces++ || typeof globalThis.Path2D !== 'function') return;
	const Native = globalThis.Path2D;
	class RecordingPath2D extends Native {
		constructor(...args) {
			super(...args);
			const shape = new Shape(),
				[source] = args;
			shapes.set(this, shape);
			if (source !== undefined) shape.append(typeof source === 'object' ? shapes.get(source) : null, IDENTITY);
		}

		addPath(path, matrix) {
			super.addPath(...(matrix === undefined ? [path] : [path, matrix]));
			shapes.get(this).append(shapes.get(path), matrix ? toMatrix(matrix) : IDENTITY);
		}
	}
	for (const name of PATH_METHODS)
		RecordingPath2D.prototype[name] = function (...args) {
			Native.prototype[name].apply(this, args);
			shapes.get(this).record(name, args);
		};
	originalPath2D = Native;
	recordingPath2D = RecordingPath2D;
	globalThis.Path2D = RecordingPath2D;
}

function releasePaths() {
	if (--activeTraces || !recordingPath2D) return;
	if (globalThis.Path2D === recordingPath2D) globalThis.Path2D = originalPath2D;
	originalPath2D = recordingPath2D = null;
}

/** Splits a color into an opaque part and alpha, because many SVG editors do not read #rrggbbaa. */
function parseColor(value) {
	const text = String(value).trim().toLowerCase();
	if (text === 'transparent') return { rgb: [0, 0, 0], alpha: 0 };
	let hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.exec(text)?.[1];
	if (hex) {
		if (hex.length < 5) hex = [...hex].map((x) => x + x).join('');
		const [r, g, b, a = 255] = hex.match(/../g).map((x) => parseInt(x, 16));
		return { rgb: [r, g, b], alpha: a / 255 };
	}
	const parts = /^rgba?\(([^)]+)\)$/
		.exec(text)?.[1]
		.trim()
		.split(/[\s,/]+/);
	if (!parts) return null;
	const rgb = parts.slice(0, 3).map(Number),
		last = parts[3] ?? '1',
		alpha = last.endsWith('%') ? parseFloat(last) / 100 : Number(last);
	return rgb.length === 3 && [...rgb, alpha].every(Number.isFinite) ? { rgb, alpha } : null;
}

const toHex = (rgb) =>
	'#' +
	rgb
		.map((n) =>
			Math.max(0, Math.min(255, Math.round(n)))
				.toString(16)
				.padStart(2, '0')
		)
		.join('');

function solid(value) {
	const color = parseColor(value);
	return color ? { color: toHex(color.rgb), alpha: color.alpha } : { color: String(value), alpha: 1 };
}

function flatten(stops) {
	if (!stops.length) return null;
	const colors = stops.map(parseColor);
	if (colors.includes(null)) return solid(stops[0]);
	// A gradient that reaches full transparency is a glow. A flat version would show a hard edge.
	if (colors.some((c) => c.alpha === 0)) return null;
	const total = colors.reduce((sum, c) => sum + c.alpha, 0);
	return {
		color: toHex([0, 1, 2].map((i) => colors.reduce((sum, c) => sum + c.rgb[i] * c.alpha, 0) / total)),
		alpha: total / colors.length
	};
}

function fontAttributes(font) {
	const match = /^(.*?)([\d.]+)px(?:\s*\/\s*\S+)?\s+(.+)$/.exec(font);
	if (!match) return { style: 'font:' + font };
	const words = match[1].split(/\s+/);
	return {
		'font-family': match[3],
		'font-size': num(+match[2]),
		'font-style': words.find((w) => /^(italic|oblique)$/.test(w)),
		'font-variant': words.find((w) => w === 'small-caps'),
		'font-weight': words.find((w) => /^(bold|bolder|lighter|\d+)$/.test(w))
	};
}

/**
 * Wraps a 2D canvas context so that its drawing can also be saved as SVG.
 * @returns {{ ctx: CanvasRenderingContext2D, svg: () => string, skipped: () => string[], release: () => void }}
 */
export function trace10(ctx, width, height) {
	if (![width, height].every((n) => Number.isFinite(n) && n > 0))
		throw new RangeError('trace10 needs a positive width and height');
	const toBase = invert(toMatrix(ctx.getTransform()));
	if (!toBase) throw new RangeError('trace10 needs an invertible canvas transform');

	let items = [],
		clips = [],
		clip = null,
		clipStack = [],
		cachedMatrix = null,
		released = false;
	const skipped = new Set(),
		gradients = new WeakMap(),
		methods = new Map();
	const matrix = () => (cachedMatrix ??= multiply(toBase, toMatrix(ctx.getTransform())));
	let current = new Shape(matrix);

	const transformAttribute = (m) => {
		const text = m.map((n) => num(n, 6)).join(' ');
		return text === IDENTITY.join(' ') ? undefined : `matrix(${text})`;
	};

	function paintOf(value) {
		if (value === null || typeof value !== 'object') return solid(value);
		if (gradients.has(value)) return flatten(gradients.get(value));
		skipped.add('pattern');
		return null;
	}

	/** Fill or stroke attributes for the current state, or null when nothing would be visible. */
	function paintAttributes(kind) {
		const operation = ctx.globalCompositeOperation ?? 'source-over';
		if (operation !== 'source-over') {
			skipped.add('globalCompositeOperation ' + operation);
			return null;
		}
		const paint = paintOf(kind === 'fill' ? ctx.fillStyle : ctx.strokeStyle);
		if (!paint) return null;
		const opacity = num(paint.alpha * (ctx.globalAlpha ?? 1), 4);
		if (opacity === '0') return null;
		const visible = opacity === '1' ? undefined : opacity;
		if (kind === 'fill') return { fill: paint.color, 'fill-opacity': visible };
		const dash = ctx.getLineDash?.() ?? [],
			cap = ctx.lineCap ?? 'butt',
			join = ctx.lineJoin ?? 'miter';
		return {
			fill: 'none',
			stroke: paint.color,
			'stroke-opacity': visible,
			'stroke-width': num(ctx.lineWidth ?? 1),
			'stroke-linecap': cap === 'butt' ? undefined : cap,
			'stroke-linejoin': join === 'miter' ? undefined : join,
			'stroke-miterlimit': join === 'miter' ? num(ctx.miterLimit ?? 10) : undefined,
			'stroke-dasharray': dash.length ? dash.map((n) => num(n)).join(' ') : undefined,
			'stroke-dashoffset': dash.length && ctx.lineDashOffset ? num(ctx.lineDashOffset) : undefined
		};
	}

	/** Resolves the optional leading Path2D argument to path data in the current local coordinates. */
	function pathData(path) {
		const inverse = invert(matrix());
		if (!inverse) return '';
		if (!path) return current.data(inverse);
		const shape = shapes.get(path);
		if (!shape || shape.unreadable) {
			skipped.add('Path2D');
			return null;
		}
		return shape.data();
	}

	function paintPath(kind, d, rule) {
		const paint = d && paintAttributes(kind);
		if (!paint) return;
		const values = {
			d,
			transform: transformAttribute(matrix()),
			...paint,
			'fill-rule': kind === 'fill' && rule === 'evenodd' ? rule : undefined
		};
		items.push({ clip, markup: `<path${attributes(values)}/>` });
	}

	function paintRect(kind, args) {
		const shape = new Shape();
		shape.record('rect', args);
		if (invert(matrix())) paintPath(kind, shape.data());
	}

	/** Distance from the canvas text baseline down to the alphabetic one, which every SVG reader supports. */
	function baselineShift(text) {
		const baseline = ctx.textBaseline ?? 'alphabetic';
		if (baseline === 'alphabetic') return 0;
		const before = ctx.measureText(text).actualBoundingBoxAscent;
		ctx.textBaseline = 'alphabetic';
		const after = ctx.measureText(text).actualBoundingBoxAscent;
		ctx.textBaseline = baseline;
		if (Number.isFinite(after - before)) return after - before;
		const size = parseFloat(/([\d.]+)px/.exec(ctx.font)?.[1] ?? 10);
		return size * ({ top: 0.8, hanging: 0.8, middle: 0.3 }[baseline] ?? -0.2);
	}

	function paintText(kind, [value, left, top, limit]) {
		const text = String(value),
			x = Number(left),
			y = Number(top);
		if (!text.trim() || !Number.isFinite(x) || !Number.isFinite(y) || !invert(matrix())) return;
		if (limit !== undefined && !(limit > 0)) return;
		const paint = paintAttributes(kind);
		if (!paint) return;
		const rtl = ctx.direction === 'rtl',
			align = ctx.textAlign ?? 'start';
		const anchor =
			align === 'center' ? 'middle' : align === 'end' || align === (rtl ? 'left' : 'right') ? 'end' : undefined;
		const squeezed = limit !== undefined && ctx.measureText(text).width > limit;
		const spacing = ctx.letterSpacing;
		const values = {
			x: num(x),
			y: num(y + baselineShift(text)),
			transform: transformAttribute(matrix()),
			...fontAttributes(ctx.font),
			'text-anchor': anchor,
			direction: rtl ? 'rtl' : undefined,
			'letter-spacing': spacing && parseFloat(spacing) ? spacing : undefined,
			textLength: squeezed ? num(Number(limit)) : undefined,
			lengthAdjust: squeezed ? 'spacingAndGlyphs' : undefined,
			...paint,
			'xml:space': 'preserve'
		};
		items.push({ clip, markup: `<text${attributes(values)}>${escapeXml(text)}</text>` });
	}

	function clear([x, y, w, h]) {
		const inverse = invert(matrix());
		if (!inverse || !w || !h) return;
		const inside = (n, from, size) =>
			n >= Math.min(from, from + size) - 0.01 && n <= Math.max(from, from + size) + 0.01;
		const covers = [
			[0, 0],
			[width, 0],
			[width, height],
			[0, height]
		].every((p) => {
			const [px, py] = apply(inverse, p);
			return inside(px, x, w) && inside(py, y, h);
		});
		if (covers && !clip) {
			items = [];
			skipped.clear();
		} else if (items.length) skipped.add('partial clearRect');
	}

	const splitPath = (args) => (args[0] !== null && typeof args[0] === 'object' ? args : [undefined, ...args]);
	const recorders = {
		save: () => clipStack.push(clip),
		restore() {
			cachedMatrix = null;
			if (clipStack.length) clip = clipStack.pop();
		},
		reset() {
			cachedMatrix = null;
			items = [];
			clips = [];
			clip = null;
			clipStack = [];
			skipped.clear();
			current = new Shape(matrix);
		},
		beginPath() {
			current = new Shape(matrix);
		},
		fill(...args) {
			const [path, rule] = splitPath(args);
			paintPath('fill', pathData(path), rule);
		},
		stroke: (path) => paintPath('stroke', pathData(path)),
		clip(...args) {
			const [path, rule] = splitPath(args),
				d = pathData(path);
			if (d === null) return;
			const id = 'trace10-clip-' + (clips.length + 1);
			const parent = clip ? `url(#${clip})` : undefined;
			const values = {
				d,
				transform: transformAttribute(matrix()),
				'clip-rule': rule === 'evenodd' ? rule : undefined
			};
			clips.push(`<clipPath${attributes({ id, 'clip-path': parent })}><path${attributes(values)}/></clipPath>`);
			clip = id;
		},
		fillRect: (...args) => paintRect('fill', args),
		strokeRect: (...args) => paintRect('stroke', args),
		clearRect: (...args) => clear(args.map(Number)),
		fillText: (...args) => paintText('fill', args),
		strokeText: (...args) => paintText('stroke', args),
		drawImage: () => skipped.add('drawImage'),
		putImageData: () => skipped.add('putImageData')
	};
	for (const name of PATH_METHODS) recorders[name] = (...args) => current.record(name, args);
	for (const name of TRANSFORM_METHODS)
		recorders[name] = () => {
			cachedMatrix = null;
		};

	function wrap(name, method) {
		if (GRADIENT_METHODS.includes(name))
			return (...args) => {
				const gradient = method.apply(ctx, args),
					addColorStop = gradient.addColorStop,
					stops = [];
				gradient.addColorStop = (offset, color) => {
					addColorStop.call(gradient, offset, color);
					stops.push(color);
				};
				gradients.set(gradient, stops);
				return gradient;
			};
		const record = Object.hasOwn(recorders, name) ? recorders[name] : null;
		return (...args) => {
			// The canvas goes first: if it rejects the call, nothing is recorded.
			const result = method.apply(ctx, args);
			record?.(...args);
			return result;
		};
	}

	const proxy = new Proxy(ctx, {
		get(target, name) {
			const value = target[name];
			if (typeof value !== 'function' || name === 'constructor') return value;
			let entry = methods.get(name);
			if (entry?.value !== value) methods.set(name, (entry = { value, wrapped: wrap(name, value) }));
			return entry.wrapped;
		},
		set(target, name, value) {
			target[name] = value;
			return true;
		}
	});

	/** Ends this trace's use of the recording Path2D. Safe to call more than once. */
	function release() {
		if (released) return;
		released = true;
		releasePaths();
	}

	function svg() {
		release();
		let body = '',
			open = null;
		for (const item of items) {
			if (item.clip !== open) {
				if (open) body += '</g>';
				if (item.clip) body += `<g clip-path="url(#${item.clip})">`;
				open = item.clip;
			}
			body += item.markup;
		}
		if (open) body += '</g>';
		const size = { width: num(width), height: num(height), viewBox: `0 0 ${num(width)} ${num(height)}` };
		const defs = clips.length ? `<defs>${clips.join('')}</defs>` : '';
		return `<svg xmlns="http://www.w3.org/2000/svg"${attributes(size)}>${defs}${body}</svg>`;
	}

	recordPaths();
	// Runs even when drawing throws and the caller never reaches svg() or release().
	queueMicrotask(release);
	return { ctx: proxy, svg, skipped: () => [...skipped], release };
}
