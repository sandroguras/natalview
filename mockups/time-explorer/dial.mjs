const COUNT = 10;

/** @param {number} value */
const normalize = (value) => {
	const angle = value % 360;
	// Adding 0 turns -0 into 0. The second modulo catches tiny negatives that round up to 360.
	return angle < 0 ? (angle + 360) % 360 : angle + 0;
};

/**
 * Spaces 10 chart glyphs at least minGap degrees apart with the least total squared movement from the largest-gap cut.
 * Keeps the cyclic order (input order for identical angles) and leaves glyphs outside crowded groups in place.
 * @param {number[]} longitudes 10 finite zodiac longitudes in degrees
 * @param {number} minGap minimum spacing in degrees, 0 to 20
 * @returns {number[]} display angles in [0, 360), in input order
 */
export function dialLayout(longitudes, minGap) {
	if (!Array.isArray(longitudes) || longitudes.length !== COUNT || !longitudes.every(Number.isFinite)) {
		throw new RangeError('longitudes must be 10 finite numbers');
	}
	if (!Number.isFinite(minGap) || minGap < 0 || minGap > 20) {
		throw new RangeError('minGap must be between 0 and 20');
	}

	const sorted = longitudes
		.map((value, index) => ({ angle: normalize(value), index }))
		.sort((a, b) => a.angle - b.angle || a.index - b.index);

	// Start after the largest empty arc. With 10 glyphs and gaps up to 20°, spreading from
	// both ends always leaves at least minGap across this cut, so no second wrap pass is needed.
	let start = 0;
	let largest = -1;
	for (let i = 0; i < COUNT; i++) {
		const previous = i ? sorted[i - 1].angle : sorted[COUNT - 1].angle - 360;
		const gap = sorted[i].angle - previous;
		if (gap > largest) {
			largest = gap;
			start = i;
		}
	}

	// Merge colliding neighbours into evenly spaced groups centred on their mean longitude.
	const groups = [];
	for (let i = 0; i < COUNT; i++) {
		const position = start + i;
		const glyph = sorted[position % COUNT];
		let group = { center: glyph.angle + (position >= COUNT ? 360 : 0), members: [glyph] };
		while (groups.length) {
			const previous = groups[groups.length - 1];
			const size = previous.members.length + group.members.length;
			if (group.center - previous.center >= (size * minGap) / 2) break;
			groups.pop();
			group = {
				center: (previous.center * previous.members.length + group.center * group.members.length) / size,
				members: [...previous.members, ...group.members]
			};
		}
		groups.push(group);
	}

	const result = new Array(COUNT);
	for (const { center, members } of groups) {
		members.forEach(({ angle, index }, i) => {
			result[index] = members.length === 1 ? angle : normalize(center + (i - (members.length - 1) / 2) * minGap);
		});
	}
	return result;
}
