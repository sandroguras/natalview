// Clip an ordered polygon against one half-space, interpolating at crossings.
export function clip13(points, axis, edge, sign = 1) {
	const out = [];
	let a = points.at(-1);
	for (const b of points) {
		const inside = sign * (b[axis] - edge) >= 0;
		if (inside !== sign * (a[axis] - edge) >= 0) {
			const f = (edge - a[axis]) / (b[axis] - a[axis]);
			out.push(a.map((v, i) => v + f * (b[i] - v)));
		}
		if (inside) out.push(b);
		a = b;
	}
	return out;
}
export function split13(points) {
	if (!points.length) return [];
	const continuous = [];
	for (const [x, y] of points) {
		const last = continuous.at(-1)?.[0] ?? x;
		continuous.push([x + 360 * Math.round((last - x) / 360), y]);
	}
	return [-360, 0, 360]
		.map((d) =>
			clip13(
				clip13(
					continuous.map(([x, y]) => [x + d, y]),
					0,
					-180
				),
				0,
				180,
				-1
			)
		)
		.filter((p) => p.length > 2);
}
export function distance13(a, b, x, y) {
	const rad = Math.PI / 180;
	const h =
		Math.sin(((b - y) * rad) / 2) ** 2 + Math.cos(b * rad) * Math.cos(y * rad) * Math.sin(((x - a) * rad) / 2) ** 2;
	return 12742 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}
export function preview13(p, contact, shared) {
	if (!contact) return {};
	if (!shared || p.soloPlanet) {
		p.soloPlanet = true;
		p.localPin = contact;
		p.localPlanet = contact.planet;
		return {};
	}
	return { pin: contact };
}
// Increasing the camera angle moves the front of the model left on screen.
export function dragYaw(origin, dx) {
	return Math.max(0, Math.min(85, origin - dx * 0.33));
}

export function studioDragSign(mode) {
	// House Tower, Planet Rose, Threads of Time and Sky orbit a camera around the model.
	return mode >= 4 && mode <= 7 ? -1 : 1;
}

export function pan13(origin, delta, size, zoom) {
	const limit = Math.max(0, (zoom - 1) / 2);
	return Math.max(-limit, Math.min(limit, origin + delta / Math.max(1, size)));
}
export function clusters13(events) {
	const groups = [];
	for (const e of events) {
		const last = groups.at(-1);
		if (!last || e.jd - last[0].jd > 14) groups.push([e]);
		else last.push(e);
	}
	return groups.filter((g) => g.length >= 2);
}
