import { bodyPosition, houseData } from '$lib/astro/ephemeris';
import type { Zodiac } from '$lib/astro/types';
import type { ExportMeta } from '$lib/export/aiText';
import { castForm } from '$lib/form/castForm';
import type { BirthFormValue } from '$lib/form/types';
import type { ShareState } from '$lib/share/link';
import { localDay } from '$lib/vedic/castVedic';

/**
 * The big three (Sun, Moon, rising) in the Western (tropical) zodiac and the Vedic (sidereal, Lahiri) one, for the
 * Big three page. Without a birth time the rising is left out and the Sun and Moon are checked over the whole local
 * day: a sign that changes during it is listed, never guessed from noon.
 */
export type BigPointId = 'sun' | 'moon' | 'asc';
/** Where a point sits in one zodiac: its longitude (local noon without a time), and every sign it is in that day. */
export interface ZodiacPlace {
	lon: number;
	/** One entry when certain; otherwise the signs it passes through that day, in order of time. */
	signs: number[];
}
/** Moves one sign back in the Vedic chart, stays in the same sign, or depends on the birth time. */
export type Shift = 'moves' | 'stays' | 'depends';
export interface BigPoint {
	id: BigPointId;
	western: ZodiacPlace;
	vedic: ZodiacPlace;
	shift: Shift;
}
export interface BigThree {
	timeKnown: boolean;
	/** Sun, Moon, then the rising when the time is known. */
	points: BigPoint[];
	/** The distance between the zodiacs at the birth (Western minus Vedic), in degrees. */
	ayanamsa: number;
}

type Day = { startJd: number; endJd: number } | null;
const ZODIACS = { western: 'tropical', vedic: 'sidereal-lahiri' } as const satisfies Record<string, Zodiac>;
const norm = (x: number) => ((x % 360) + 360) % 360;
const signOf = (lon: number) => Math.floor(norm(lon) / 30);

function lonAt(id: BigPointId, jd: number, lat: number, lon: number, zodiac: Zodiac): number {
	// Any house system gives the same Ascendant; Porphyry works at every latitude.
	return id === 'asc' ? houseData(jd, lat, lon, 'porphyry', zodiac).asc : bodyPosition(jd, id, zodiac).lon;
}

function placeIn(id: BigPointId, jd: number, lat: number, lon: number, zodiac: Zodiac, day: Day): ZodiacPlace {
	const at = lonAt(id, jd, lat, lon, zodiac);
	if (!day) return { lon: at, signs: [signOf(at)] };
	// The Sun and Moon only move forward, so the day's start, noon and end catch every sign they pass through.
	const signs = [...new Set([lonAt(id, day.startJd, lat, lon, zodiac), at, lonAt(id, day.endJd, lat, lon, zodiac)].map(signOf))];
	return { lon: at, signs };
}

function shiftOf(w: ZodiacPlace, v: ZodiacPlace): Shift {
	if (w.signs.length !== 1 || v.signs.length !== 1) return 'depends';
	return w.signs[0] === v.signs[0] ? 'stays' : 'moves';
}

/** The big three at a moment and place. `day` (the whole local birth day) when the time is unknown. */
export function bigThreeAt(input: { jdUT: number; lat: number; lon: number; day: Day }): BigThree {
	const { jdUT, lat, lon, day } = input;
	const ids: BigPointId[] = day ? ['sun', 'moon'] : ['sun', 'moon', 'asc'];
	const points = ids.map((id) => {
		const western = placeIn(id, jdUT, lat, lon, ZODIACS.western, day);
		const vedic = placeIn(id, jdUT, lat, lon, ZODIACS.vedic, day);
		return { id, western, vedic, shift: shiftOf(western, vedic) };
	});
	return { timeKnown: !day, points, ayanamsa: norm(points[0].western.lon - points[0].vedic.lon) };
}

export type BigThreeCast =
	| { kind: 'ok'; bigThree: BigThree; meta: ExportMeta; share: ShareState }
	| { kind: 'incomplete' }
	| { kind: 'timeZone' }
	| { kind: 'calculation' };

/** A birth form as its big three, with what the share link needs. The ephemeris must be loaded. */
export function castBigThree(form: BirthFormValue): BigThreeCast {
	// Cast as a Western chart for the moment, the place and the link (the links to the full charts use it).
	const r = castForm(form, { zodiac: 'tropical', houseSystem: 'placidus', node: form.settings.node });
	if (r.kind !== 'ok') return r;
	const { jdUT, lat, lon, timeKnown } = r.chart.input;
	try {
		const bigThree = bigThreeAt({ jdUT, lat, lon, day: timeKnown ? null : localDay(form, jdUT) });
		return { kind: 'ok', bigThree, meta: r.meta, share: r.share };
	} catch {
		return { kind: 'calculation' };
	}
}

/** What the headline and the sentence under it talk about. */
export interface BigThreeSummary {
	moved: BigPointId[];
	stayed: BigPointId[];
	depends: BigPointId[];
	timeKnown: boolean;
}

export function summarize(b: BigThree): BigThreeSummary {
	const by = (s: Shift) => b.points.filter((p) => p.shift === s).map((p) => p.id);
	return { moved: by('moves'), stayed: by('stays'), depends: by('depends'), timeKnown: b.timeKnown };
}
