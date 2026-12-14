// The event chart endpoint: the chart of a moment, a few birth charts, and the contacts between them
// (docs/event-chart-api.md). It only calculates. Birth data arrives only in the POST body; nothing about it is stored
// or logged.
import { buildChart } from '$lib/astro/chart';
import { skyContacts, type SkyContact } from '$lib/astro/contacts';
import { initEphemeris } from '$lib/astro/ephemeris';
import { DEFAULT_SETTINGS, type Aspect, type Chart } from '$lib/astro/types';
import { validZone } from '$lib/share/link';
import { composeDate, isAllowedBirthDate, MIN_BIRTH_DATE, todayIso } from '$lib/time/dates';
import { resolveBirthTime, type BirthTimeResult } from '$lib/time/resolve';
import { jdNow } from '$lib/vedic/dashaView';
import { inRange, isObject, TIME } from './compute';
import { authorized, json, logFailure } from './handle';
import type { ApiPoint } from './types';

export const MAX_PEOPLE = 20;
export const MAX_EVENT_BODY_CHARS = 8000;
const MAX_ID = 64;
const MAX_DAYS_AHEAD = 366;
const MS_PER_DAY = 86400000;
/** Stands in for an unknown birth place: noon UTC, and no houses to cast. */
const NO_PLACE = { lat: 0, lon: 0, tz: 'UTC' };

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MOMENT = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?Z$/;

export interface EventPerson {
	/** The caller's own label, sent back in the answer. */
	id: string;
	/** YYYY-MM-DD */
	date: string;
	/** HH:MM on the local clock; null when unknown */
	time: string | null;
	/** Null only when the time is unknown. */
	place: { lat: number; lon: number; tz: string } | null;
	overlap?: 'earlier' | 'later';
}

export interface EventRequest {
	/** The moment in UTC: YYYY-MM-DDTHH:MMZ, with or without seconds. */
	at: string;
	place: { lat: number; lon: number };
	people: EventPerson[];
}

export interface EventPoint extends ApiPoint {
	/** Degrees per day. */
	speed: number;
}

export type EventReply =
	| {
			status: 'ok';
			event: { at: string; points: EventPoint[]; cusps: number[] | null; aspects: Aspect[] };
			people: {
				id: string;
				timeKnown: boolean;
				points: EventPoint[];
				cusps: number[] | null;
				contacts: SkyContact[];
			}[];
	  }
	| { status: 'invalid'; field: 'at' }
	| { status: 'invalid'; field: 'date'; person: string }
	| { status: 'gap'; person: string }
	| (Extract<BirthTimeResult, { status: 'overlap' }> & { person: string });

/** Whether a YYYY-MM-DD day exists. */
function realDate(date: unknown): date is string {
	const m = typeof date === 'string' ? date.match(DATE) : null;
	return m !== null && composeDate(m[3], m[2], m[1]) !== null;
}

function parsePerson(x: unknown): EventPerson | null {
	if (!isObject(x)) return null;
	const { id, date, time, place, overlap } = x;
	if (typeof id !== 'string' || id.length === 0 || id.length > MAX_ID) return null;
	if (!realDate(date)) return null;
	if (time !== null && (typeof time !== 'string' || !TIME.test(time))) return null;
	if (overlap !== undefined && overlap !== 'earlier' && overlap !== 'later') return null;
	// A local clock time means nothing without its place.
	if (place === null) return time === null ? { id, date, time, place, overlap } : null;
	if (!isObject(place)) return null;
	const { lat, lon, tz } = place;
	if (!inRange(lat, -90, 90) || !inRange(lon, -180, 180) || !validZone(tz)) return null;
	return { id, date, time, place: { lat, lon, tz }, overlap };
}

/** Shape check only; null when the body is not an EventRequest. */
export function parseEventRequest(body: unknown): EventRequest | null {
	if (!isObject(body) || !isObject(body.place) || !Array.isArray(body.people)) return null;
	const { at, place } = body;
	const { lat, lon } = place as Record<string, unknown>;
	if (typeof at !== 'string' || !realDate(at.match(MOMENT)?.[1])) return null;
	if (!inRange(lat, -90, 90) || !inRange(lon, -180, 180)) return null;
	if (body.people.length > MAX_PEOPLE) return null;
	const people: EventPerson[] = [];
	for (const x of body.people) {
		const person = parsePerson(x);
		if (!person || people.some((p) => p.id === person.id)) return null;
		people.push(person);
	}
	return { at, place: { lat, lon }, people };
}

const apiPoints = (chart: Chart): EventPoint[] =>
	chart.points.map(({ id, lon, speed, sign, house, retrograde }) => ({ id, lon, speed, sign, house, retrograde }));

/** Ephemeris must be loaded. Throws when the engine fails; callers answer 500. */
export function computeEventChart(req: EventRequest, now: Date): EventReply {
	const at = new Date(req.at);
	if (at.toISOString().slice(0, 10) < MIN_BIRTH_DATE || at.getTime() > now.getTime() + MAX_DAYS_AHEAD * MS_PER_DAY) {
		return { status: 'invalid', field: 'at' };
	}
	const settings = { ...DEFAULT_SETTINGS };
	const sky = buildChart({ jdUT: jdNow(at), ...req.place, timeKnown: true, settings });

	const people: Extract<EventReply, { status: 'ok' }>['people'] = [];
	for (const { id, date, time, place, overlap } of req.people) {
		if (!isAllowedBirthDate(date, todayIso(now))) return { status: 'invalid', field: 'date', person: id };
		const { lat, lon, tz } = place ?? NO_PLACE;
		let born = resolveBirthTime({ date, time, tz, lon, overlap });
		// Where the clocks skipped or repeated noon itself, an unknown time is noon UTC, as without a place.
		if (time === null && (born.status === 'gap' || born.status === 'overlap')) {
			born = resolveBirthTime({ date, time, tz: NO_PLACE.tz, lon: NO_PLACE.lon });
		}
		if (born.status === 'out-of-range') return { status: 'invalid', field: 'date', person: id };
		if (born.status === 'gap') return { status: 'gap', person: id };
		if (born.status === 'overlap') return { ...born, person: id };
		const natal = buildChart({ jdUT: born.jdUT, lat, lon, timeKnown: born.timeKnown, settings });
		people.push({
			id,
			timeKnown: born.timeKnown,
			points: apiPoints(natal),
			cusps: natal.cusps,
			contacts: skyContacts(sky, natal)
		});
	}
	return {
		status: 'ok',
		event: { at: at.toISOString(), points: apiPoints(sky), cusps: sky.cusps, aspects: sky.aspects },
		people
	};
}

export async function handleEventChart(
	raw: string,
	auth: string | null,
	deps: { key: string; now?: Date }
): Promise<Response> {
	if (!authorized(auth, deps.key)) return json(401, { error: 'unauthorized' });
	if (raw.length > MAX_EVENT_BODY_CHARS) return json(400, { error: 'bad_request' });
	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		return json(400, { error: 'bad_request' });
	}
	const req = parseEventRequest(body);
	if (!req) return json(400, { error: 'bad_request' });
	try {
		await initEphemeris();
		return json(200, computeEventChart(req, deps.now ?? new Date()));
	} catch (err) {
		logFailure('event', err);
		return json(500, { error: 'unavailable' });
	}
}
