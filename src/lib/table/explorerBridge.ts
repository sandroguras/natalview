/**
 * Moves an open chart between the Time Explorer iframe and the timing and dashboard pages. The birth and the cursor
 * travel only after '#' or in a window message, never in a query string, and nothing here is logged or stored.
 * The parent checks a message's origin and source before it calls explorerExit.
 */
import { parseAdvanced } from '$lib/astro/advanced';
import { ASPECT_ANGLES } from '$lib/astro/aspects';
import { PLANETS } from '$lib/astro/electionTypes';
import { julianDayUT } from '$lib/astro/julian';
import { ALL_BODIES, type BodyId, type HouseSystem } from '$lib/astro/types';
import { decodeShare, encodeShare, type ShareState } from '$lib/share/link';
import { isAllowedBirthDate, todayIso } from '$lib/time/dates';
import { resolveBirthTime, type BirthTimeResult } from '$lib/time/resolve';
import { timingLimits, type TimingContact } from './timingContacts';

export type Tool = 'explorer' | 'dashboard' | 'timing';

/** What was selected in a tool. `minute` is a Julian Day (UT) on a whole minute. */
export interface Cursor {
	minute?: number;
	planet?: BodyId;
	key?: string;
}

/** A chart as the Explorer's own form keeps it: `bt` is empty when the birth time is unknown. */
export interface ExplorerChart {
	bd: string;
	bt: string;
	zone: string;
	lat: string;
	lng: string;
}

export interface ExplorerLabels {
	dashboard: string;
	timing: string;
	explorer: string;
}

/** A transit in the Explorer's own numbers, the same as in its list of exact transits. */
export interface ExplorerContact {
	/** The moving planet: 5 Jupiter to 9 Pluto. */
	planet: number;
	/** The natal point: 0 Sun to 6 Saturn, 7 Ascendant, 8 Midheaven. */
	target: number;
	/** 0, 60, 90, 120 or 180. */
	angle: number;
}

export interface ExplorerInit {
	type: 'nv-init';
	chart: ExplorerChart;
	/** Julian Day (UT). */
	birth: number;
	sample: boolean;
	minute?: number;
	/** The transit selected in timing. Absent when there is none, or none that the Explorer follows. */
	contact?: ExplorerContact;
	/** The orb in degrees that timing and the dashboard use for the contact's aspect. Only ever sent with a contact. */
	timingOrb?: number;
	/** Swiss Ephemeris letter. */
	houseSystem: string;
	sidereal: boolean;
	labels: ExplorerLabels;
}

export interface ExplorerExit {
	tool: Exclude<Tool, 'explorer'>;
	fragment: string;
	cursor: Cursor;
}

/** The same letters as in ephemeris.ts, which would bring the whole engine along. */
const HOUSE_LETTER: Record<HouseSystem, string> = {
	placidus: 'P',
	'whole-sign': 'W',
	koch: 'K',
	equal: 'E',
	porphyry: 'O',
	regiomontanus: 'R',
	campanus: 'C'
};
const HOUSES = Object.keys(HOUSE_LETTER) as HouseSystem[];

const UNIX_EPOCH = 2440587.5;
const MINUTES = 1440;
const MAX_KEY = 200;
/** The years the site calculates, 1800 to 2399. */
const FIRST_MOMENT = julianDayUT(1800, 1, 1, 0);
const LAST_MOMENT = julianDayUT(2400, 1, 1, 0);

const fromUnixMinutes = (minutes: number) => UNIX_EPOCH + minutes / MINUTES;
/** The minute a moment falls in, counted as the timing panels count it. */
const toUnixMinutes = (jd: number) => Math.floor((jd - UNIX_EPOCH) * MINUTES + 0.0001);

/** The start of the minute, or undefined for anything but a Julian Day the site can calculate. */
function cleanMinute(value: unknown): number | undefined {
	if (typeof value !== 'number' || !(value >= FIRST_MOMENT && value < LAST_MOMENT)) return undefined;
	return fromUnixMinutes(toUnixMinutes(value));
}

/** Control characters and halves of surrogate pairs are refused: the second cannot be written in an address. */
const validKey = (key: string) => key.length > 0 && key.length <= MAX_KEY && !/[\p{Cc}\p{Cs}]/u.test(key);

/**
 * The cursor at the end of an address: ";nv-minute=…;nv-planet=…;nv-key=…", each part optional. No share link holds a
 * ';', long, short or pair. The minute is counted from 1970, so it can be negative.
 */
const SUFFIX = /(?:;nv-(?:minute|planet|key)=[^;]*)+$/;

/** Splits an address into the chart's own fragment and the cursor. A part that cannot be read is dropped. */
export function parseCursor(hash: string): { fragment: string; cursor: Cursor } {
	const suffix = hash.match(SUFFIX)?.[0] ?? '';
	const own = hash.slice(0, hash.length - suffix.length);
	const cursor: Cursor = {};
	for (const part of suffix.split(';').filter(Boolean)) {
		const at = part.indexOf('=');
		const name = part.slice(0, at);
		const value = part.slice(at + 1);
		if (name === 'nv-minute') {
			const minute = /^-?\d{1,10}$/.test(value) ? cleanMinute(fromUnixMinutes(Number(value))) : undefined;
			if (minute !== undefined) cursor.minute = minute;
		} else if (name === 'nv-planet') {
			const planet = ALL_BODIES.find((id) => id === value);
			if (planet) cursor.planet = planet;
		} else {
			try {
				const key = decodeURIComponent(value);
				if (validKey(key)) cursor.key = key;
			} catch {
				// Cut short or edited by hand: the chart still opens, without the key.
			}
		}
	}
	return { fragment: own === '#' ? '' : own, cursor };
}

/** The address for a tool: the chart's own fragment with the cursor after it, or untouched when there is no cursor. */
export function toolHash(fragment: string, cursor: Cursor): string {
	const minute = cleanMinute(cursor.minute);
	let suffix = '';
	if (minute !== undefined) suffix += `;nv-minute=${toUnixMinutes(minute)}`;
	if (cursor.planet !== undefined && ALL_BODIES.includes(cursor.planet)) suffix += `;nv-planet=${cursor.planet}`;
	if (cursor.key !== undefined && validKey(cursor.key)) suffix += `;nv-key=${encodeURIComponent(cursor.key)}`;
	if (!suffix) return fragment;
	return (parseCursor(fragment).fragment || '#') + suffix;
}

/** The selection to carry on: only a contact of the selected planet that is among those in orb. */
export function selectedContact(
	contacts: readonly TimingContact[],
	planet: BodyId | null,
	key: string | null
): Required<Pick<Cursor, 'planet' | 'key'>> | null {
	const found = contacts.some((c) => c.moving === planet && `${c.moving}-${c.natal}-${c.type}` === key);
	return found && planet !== null && key !== null ? { planet, key } : null;
}

/** The first of the Explorer's moving planets, Jupiter. */
const FIRST_SLOW = 5;
/** The Explorer's natal points, in its order. */
const TARGETS: readonly BodyId[] = [...PLANETS.slice(0, 7), 'asc', 'mc'];
/** Unknown or only approximate without a birth time. */
const NEEDS_TIME: readonly BodyId[] = ['moon', 'asc', 'mc'];

/** The cursor's contact, "saturn-mc-square". Undefined unless the Explorer follows it and the chart allows it. */
function explorerContact(share: ShareState, { planet, key }: Cursor): ExplorerContact | undefined {
	const parts = key?.split('-') ?? [];
	if (parts.length !== 3) return undefined;
	const [moving, natal, type] = parts;
	const mover = PLANETS.findIndex((id) => id === moving);
	const target = TARGETS.findIndex((id) => id === natal);
	const aspect = ASPECT_ANGLES.find(([id]) => id === type);
	if (moving !== planet || mover < FIRST_SLOW || target < 0 || !aspect) return undefined;
	if (share.time === null && NEEDS_TIME.includes(TARGETS[target])) return undefined;
	if (share.settings.advanced?.disabled.includes(aspect[0])) return undefined;
	return { planet: mover, target, angle: aspect[1] };
}

/** The timing limit for a contact's aspect. Undefined when it is not an orb the settings can hold. */
function contactOrb(share: ShareState, { angle }: ExplorerContact): number | undefined {
	const found = timingLimits(share.settings.advanced).find((l) => l.angle === angle);
	if (!found) return undefined;
	return parseAdvanced({ disabled: [], orbs: { [found.type]: found.limit }, asteroids: [] })?.orbs[found.type];
}

/** The message that opens a chart in the Explorer. Plain values only, so it can be posted to another window. */
export function explorerInit(
	share: ShareState,
	birth: number,
	sample: boolean,
	cursor: Cursor,
	labels: ExplorerLabels
): ExplorerInit {
	const minute = cleanMinute(cursor.minute);
	const contact = explorerContact(share, cursor);
	const timingOrb = contact && contactOrb(share, contact);
	return {
		type: 'nv-init',
		chart: {
			bd: share.date,
			bt: share.time ?? '',
			zone: share.tz,
			lat: String(share.lat),
			lng: String(share.lon)
		},
		birth,
		sample,
		...(minute === undefined ? {} : { minute }),
		...(contact === undefined ? {} : { contact }),
		...(timingOrb === undefined ? {} : { timingOrb }),
		houseSystem: HOUSE_LETTER[share.settings.houseSystem],
		sidereal: share.settings.zodiac === 'sidereal-lahiri',
		labels: { dashboard: labels.dashboard, timing: labels.timing, explorer: labels.explorer }
	};
}

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

/** A coordinate as typed. Null when blank: a share link cannot hold a chart without a place. */
function coordinate(value: unknown, limit: number): number | null {
	if (typeof value !== 'string' || !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())) return null;
	const number = Number(value);
	return Math.abs(number) <= limit ? number : null;
}

type Birth = Pick<ShareState, 'date' | 'time' | 'tz' | 'lat' | 'lon'>;

/** The birth in a message, null when a field is missing or malformed. Its zone is checked when it is resolved. */
function readChart(value: unknown): Birth | null {
	if (!isFields(value)) return null;
	const { bd, bt, zone } = value;
	const lat = coordinate(value.lat, 90);
	const lon = coordinate(value.lng, 180);
	if (typeof bd !== 'string' || typeof bt !== 'string' || typeof zone !== 'string') return null;
	if (lat === null || lon === null) return null;
	if (!/^\d{4}-\d{2}-\d{2}$/.test(bd) || !/^(?:|([01]\d|2[0-3]):[0-5]\d)$/.test(bt)) return null;
	return { date: bd, time: bt || null, tz: zone.trim(), lat, lon };
}

/** Within the half minute that an offset loses when it is rounded to whole minutes. */
const sameMoment = (a: number, b: number) => Math.abs(a - b) * MINUTES < 0.75;

const resolve = (birth: Birth, offsetOverrideMinutes?: number): BirthTimeResult =>
	resolveBirthTime({ date: birth.date, time: birth.time, tz: birth.tz, lon: birth.lon, offsetOverrideMinutes });

/**
 * The offset that puts an edited local time at the moment the Explorer shows. It is marked as set when the zone alone
 * would not give it: one of a repeated hour's two, or a zone the browser's data reads differently from the site's.
 */
function offsetFor(birth: Birth, jdUT: number): Pick<ShareState, 'offsetMinutes' | 'offsetSet'> | null {
	const zone = resolve(birth);
	if (zone.status === 'gap' || zone.status === 'out-of-range') return null;
	if (zone.status === 'ok' && sameMoment(zone.jdUT, jdUT)) {
		return { offsetMinutes: zone.offsetMinutes, offsetSet: false };
	}
	const [y, m, d] = birth.date.split('-').map(Number);
	const [hour, minute] = (birth.time ?? '12:00').split(':').map(Number);
	const exact = (julianDayUT(y, m, d, hour + minute / 60) - jdUT) * MINUTES;
	if (zone.status === 'overlap') {
		const picked = [zone.earlierOffsetMinutes, zone.laterOffsetMinutes].find((o) => Math.abs(o - exact) < 0.75);
		return picked === undefined ? null : { offsetMinutes: picked, offsetSet: true };
	}
	const offsetMinutes = Math.round(exact);
	return Math.abs(offsetMinutes) <= 840 ? { offsetMinutes, offsetSet: true } : null;
}

/** The chart's fragment after the Explorer: the original one unless the chart or its settings changed there. */
function exitFragment(
	share: ShareState,
	fragment: string,
	edited: Birth,
	jdUT: number,
	houseSystem: HouseSystem,
	sidereal: boolean
): string | null {
	const samePlace = edited.lat === share.lat && edited.lon === share.lon && edited.tz === share.tz;
	const original = resolve(share, share.offsetSet ? share.offsetMinutes : undefined);
	const sameBirth =
		samePlace &&
		edited.date === share.date &&
		edited.time === share.time &&
		original.status === 'ok' &&
		sameMoment(original.jdUT, jdUT);
	const sameSettings =
		houseSystem === share.settings.houseSystem && sidereal === (share.settings.zodiac === 'sidereal-lahiri');
	if (sameBirth && sameSettings) return fragment;

	const next: ShareState = {
		...share,
		settings: { ...share.settings, houseSystem, zodiac: sidereal ? 'sidereal-lahiri' : 'tropical' }
	};
	if (!sameBirth) {
		if (!isAllowedBirthDate(edited.date, todayIso())) return null;
		const offset = offsetFor(edited, jdUT);
		if (!offset) return null;
		Object.assign(next, edited, offset);
	}
	if (!samePlace) {
		// A short link finds its zone and coordinates by the city's id, so an edited place cannot keep it.
		next.placeId = null;
		next.placeLabel = `${edited.lat.toFixed(4)}, ${edited.lon.toFixed(4)}`;
		delete next.lookupName;
	}
	const encoded = encodeShare(next);
	return decodeShare(encoded) ? `#${encoded}` : null;
}

/**
 * Reads the Explorer's request to open another tool. Null for anything that is not a complete, valid message, and for
 * a chart the site cannot open: no coordinates, a time the clocks skipped, a birth before 1900 or in the future.
 */
export function explorerExit(data: unknown, share: ShareState, fragment: string): ExplorerExit | null {
	if (!isFields(data) || data.type !== 'nv-open') return null;
	const { tool, birth, sidereal } = data;
	if (tool !== 'dashboard' && tool !== 'timing') return null;
	const minute = cleanMinute(data.minute);
	const houseSystem = HOUSES.find((id) => HOUSE_LETTER[id] === data.houseSystem);
	const edited = readChart(data.chart);
	if (minute === undefined || !houseSystem || !edited) return null;
	if (typeof birth !== 'number' || !Number.isFinite(birth) || typeof sidereal !== 'boolean') return null;
	try {
		const next = exitFragment(share, fragment, edited, birth, houseSystem, sidereal);
		return next === null ? null : { tool, fragment: next, cursor: { minute } };
	} catch {
		// A date or zone that does not exist.
		return null;
	}
}
