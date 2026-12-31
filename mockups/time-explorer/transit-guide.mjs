// Facts and wording for a moving-to-natal contact in Time Explorer.
// build.mjs inlines this file inside a function, so it has no dependencies and reads no page state.

const SIGNS = 'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
// Degrees. Half an arcminute, the same limit the dashboard uses for its Exact label.
const EXACT = 1 / 120;
// Days, about 1.7 seconds. Two times this close are the same moment.
const SAME_TIME = 2e-5;
// Days. Repeated searches find the same crossing within seconds.
const SAME_CONTACT = 0.01;

const MOVING = [
	['the Sun', 'purpose and visibility', 'bring into focus'],
	['the Moon', 'feelings and daily needs', 'make more room for'],
	['Mercury', 'communication and choices', 'think through'],
	['Venus', 'affection and values', 'bring more care to'],
	['Mars', 'drive and assertion', 'address directly'],
	['Jupiter', 'growth and confidence', 'build on'],
	['Saturn', 'limits, commitment and structure', 'renegotiate'],
	['Uranus', 'change and independence', 'approach differently'],
	['Neptune', 'imagination and ideals', 'reimagine'],
	['Pluto', 'power and deep change', 'let go of or rebuild']
];
const TARGETS = [
	['Sun', 'identity and direction', 'personal goals'],
	['Moon', 'emotional needs and home', 'home routines'],
	['Mercury', 'thinking and communication', 'conversations'],
	['Venus', 'relationships and values', 'relationship agreements'],
	['Mars', 'action and boundaries', 'boundaries'],
	['Jupiter', 'growth and beliefs', 'beliefs'],
	['Saturn', 'duties and long-term commitments', 'long-term commitments'],
	['Ascendant', 'self-presentation and first impressions', 'ways of presenting yourself'],
	['Midheaven', 'career and public responsibilities', 'responsibilities']
];
const ASPECTS = {
	0: ['conjunction', 'a merging of'],
	30: ['semisextile', 'a slight adjustment between'],
	45: ['semisquare', 'minor friction between'],
	60: ['sextile', 'an opening for cooperation between'],
	72: ['quintile', 'a creative link between'],
	90: ['square', 'tension between'],
	120: ['trine', 'an easy flow between'],
	135: ['sesquiquadrate', 'restless friction between'],
	144: ['biquintile', 'a creative link between'],
	150: ['quincunx', 'an awkward adjustment between'],
	180: ['opposition', 'a balancing of']
};

const pad = (n) => String(n).padStart(2, '0');
const wrap = (d) => d - 360 * Math.round(d / 360);

/** Degree within its sign and the full sign name, rounded down to the arcminute. */
export function signPosition(lon) {
	const minutes = Math.floor((((lon % 360) + 360) % 360) * 60) % 21600;
	return `${Math.floor(minutes / 60) % 30}°${pad(minutes % 60)}′ ${SIGNS[Math.floor(minutes / 1800)]}`;
}

/** An unsigned arc to the nearest arcsecond. */
export function arcText(degrees) {
	const seconds = Math.round(Math.abs(degrees) * 3600);
	return `${Math.floor(seconds / 3600)}°${pad(Math.floor(seconds / 60) % 60)}′${pad(seconds % 60)}″`;
}

/**
 * Where a moving planet stands against an aspect to a fixed natal longitude.
 * @param {{ lon: number, speed: number }} moving
 */
export function contactState(moving, natal, angle, orb) {
	const signed = wrap(moving.lon - natal);
	const separation = Math.abs(signed);
	const delta = separation - angle;
	const distance = Math.abs(delta);
	return {
		separation,
		distance,
		inside: distance <= orb,
		retrograde: moving.speed < 0,
		phase: distance < EXACT ? 'Exact' : delta * Math.sign(signed) * moving.speed < 0 ? 'Applying' : 'Separating'
	};
}

/** Whether a contact from Timing should open with Timing's tolerance, because Explorer's own would leave it out. */
export function opensWithTimingOrb(distance, explorerOrb, timingOrb) {
	return distance <= timingOrb && distance > explorerOrb;
}

/** What to say when the selected time has no interval to list. `passes` counts the exact passes offered below. */
export function emptySeriesText({ orb, inside, passes }) {
	if (inside && !passes) return 'No crossings found in this search.';
	const reason = inside
		? 'No crossings were found for this interval.'
		: `The selected time is outside the ${orb}° tolerance, so it has no interval here.`;
	return reason + (passes ? ' Exact passes at other times are listed below.' : '');
}

/**
 * The selected exact contact with its retrograde repeats, and the times it enters and leaves tolerance.
 * Consecutive contacts at one longitude belong together when the planet turned between them. Two in the
 * same direction are a full revolution apart.
 * @param {{ jd: number, angle: number }[]} crossings sorted hits at the exact angle and both tolerance limits
 * @param {(jd: number) => { lon: number, speed: number }} sample
 */
export function transitSeries(crossings, { angle, natal, selected, sample }) {
	const all = crossings.map(({ jd, angle: level }) => {
		const { lon, speed } = sample(jd);
		const signed = wrap(lon - natal);
		if (level === angle)
			return { jd, kind: 'exact', speed, side: angle === 0 || angle === 180 ? 0 : Math.sign(signed) };
		const approaching = (Math.abs(signed) - angle) * Math.sign(signed) * speed < 0;
		return { jd, kind: approaching ? 'entry' : 'exit', speed };
	});
	const exact = all.filter((row) => row.kind === 'exact');
	const near = exact.reduce(
		(best, row, i) => (best < 0 || Math.abs(row.jd - selected) < Math.abs(exact[best].jd - selected) ? i : best),
		-1
	);
	if (near < 0 || Math.abs(exact[near].jd - selected) > SAME_CONTACT) {
		// The moving planet can turn inside the tolerance without reaching the exact angle.
		const before = all.findLast((row) => row.jd <= selected);
		const after = all.find((row) => row.jd > selected);
		const entryMissing = before?.kind !== 'entry';
		const exitMissing = after?.kind !== 'exit';
		const rows = [...(entryMissing ? [] : [before]), ...(exitMissing ? [] : [after])];
		return { rows, total: 0, entryMissing, exitMissing };
	}

	const repeats = (a, b) => !!a && !!b && a.side === b.side && a.speed * b.speed < 0;
	let first = near,
		last = near;
	while (repeats(exact[first - 1], exact[first])) first--;
	while (repeats(exact[last], exact[last + 1])) last++;

	let from = all.indexOf(exact[first]),
		to = all.indexOf(exact[last]);
	const entryMissing = all[from - 1]?.kind !== 'entry';
	const exitMissing = all[to + 1]?.kind !== 'exit';
	if (!entryMissing) from--;
	if (!exitMissing) to++;

	let number = 0;
	const rows = all.slice(from, to + 1).map(({ jd, kind, speed }) => ({
		jd,
		kind,
		retrograde: speed < 0,
		number: kind === 'exact' ? ++number : null
	}));
	return { rows, total: number, entryMissing, exitMissing };
}

/** The exact contacts on either side of a time. */
export function exactNeighbours(rows, jd) {
	const exact = rows.filter((row) => row.kind === 'exact');
	return {
		previous: exact.findLast((row) => row.jd < jd - SAME_TIME) ?? null,
		next: exact.find((row) => row.jd > jd + SAME_TIME) ?? null
	};
}

/**
 * Symbolic wording and a question. Null when the reading would depend on an unknown birth time: the
 * angles need one, and the Moon can move by several degrees within the day.
 */
export function transitReading({ planet, target, angle }, timeKnown = true) {
	const moving = MOVING[planet],
		point = TARGETS[target],
		aspect = ASPECTS[angle];
	if (!moving || !point || !aspect || (!timeKnown && (target === 1 || target > 6))) return null;
	return {
		aspect: aspect[0],
		meaning: `In astrological symbolism, this ${aspect[0]} suggests ${aspect[1]} ${moving[0]}’s themes of ${moving[1]} and the themes of your natal ${point[0]}: ${point[1]}.`,
		question: `Which ${point[2]} would you like to ${moving[2]}?`
	};
}

/** Whether a jump continues from the time the last one showed. If so, its original time still applies. */
export function continuesFrom(shownAt, jd) {
	return Math.abs(shownAt - jd) <= SAME_TIME;
}
