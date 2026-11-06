/**
 * Short, readable share links that keep birth data after '#', so nothing reaches the server:
 *   1992-06-03_0740_lisbon-2267057                  date, time, city slug + GeoNames id
 *   1992-06-03_x_lisbon-2267057                     unknown time
 *   1992-06-03_0740_38.7167,-9.1333,Europe/Lisbon   coordinates and zone instead of a city
 *   …_sidereal_koch_mean-node_utc+0400              settings that differ from LINK_BASE, hand-set offset
 * The slug tells the site which small place shard to load to find the id.
 */
import type { ChartSettings, HouseSystem } from '$lib/astro/types';
import { normalize } from '$lib/places/normalize';
import { validZone, type ShareState } from './link';

export type ShortPlace = { kind: 'id'; id: number; slug: string } | { kind: 'coords'; lat: number; lon: number; tz: string };

export interface ShortLink {
	date: string;
	time: string | null;
	place: ShortPlace;
	settings: ChartSettings;
	/** Present only when the visitor typed the offset by hand. */
	offsetMinutes?: number;
}

const HOUSES: HouseSystem[] = ['placidus', 'whole-sign', 'koch', 'equal', 'porphyry', 'regiomontanus', 'campanus'];
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * What a link with no setting tokens means. Fixed when links began (true node then), so links already
 * shared keep showing the same chart after the site's default moved to the mean node.
 */
const LINK_BASE: ChartSettings = { zodiac: 'tropical', houseSystem: 'placidus', node: 'true' };

/** "São Paulo, São Paulo, Brazil" → "sao-paulo". */
export function placeSlug(label: string): string {
	const s = normalize(label.split(',')[0]).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
	return s || 'place';
}

export function encodeShort(l: ShortLink): string {
	const time = l.time ? l.time.replace(':', '') : 'x';
	const place = l.place.kind === 'id' ? `${l.place.slug}-${l.place.id}` : `${l.place.lat},${l.place.lon},${l.place.tz}`;
	const parts = [l.date, time, place];
	if (l.settings.zodiac !== LINK_BASE.zodiac) parts.push('sidereal');
	if (l.settings.houseSystem !== LINK_BASE.houseSystem) parts.push(l.settings.houseSystem);
	if (l.settings.node !== LINK_BASE.node) parts.push('mean-node');
	if (l.offsetMinutes !== undefined) {
		const m = Math.abs(l.offsetMinutes);
		parts.push(`utc${l.offsetMinutes < 0 ? '-' : '+'}${pad(Math.floor(m / 60))}${pad(m % 60)}`);
	}
	return parts.join('_');
}

const TOKEN = `(?:sidereal|mean-node|${HOUSES.join('|')}|utc[+-]\\d{4})`;
const SHAPE = new RegExp(`^(\\d{4}-\\d{2}-\\d{2})_(\\d{4}|x)_(.+?)((?:_${TOKEN})*)$`);

const validDate = (d: string) => {
	const [y, m, day] = d.split('-').map(Number);
	const dt = new Date(Date.UTC(y, m - 1, day));
	return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === day;
};

function parsePlace(s: string): ShortPlace | null {
	const coords = s.match(/^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?),(.+)$/);
	if (coords) {
		const lat = Number(coords[1]);
		const lon = Number(coords[2]);
		if (Math.abs(lat) > 90 || Math.abs(lon) > 180 || !validZone(coords[3])) return null;
		return { kind: 'coords', lat, lon, tz: coords[3] };
	}
	const city = s.match(/^([\p{L}\p{N}-]+)-(\d{1,9})$/u);
	if (!city) return null;
	return { kind: 'id', id: Number(city[2]), slug: city[1] };
}

/** Returns null for anything that is not a complete, valid short link (old long links included). */
export function parseShort(fragment: string): ShortLink | null {
	let raw = fragment.replace(/^#/, '');
	try {
		raw = decodeURIComponent(raw);
	} catch {
		return null;
	}
	const m = raw.match(SHAPE);
	if (!m || !validDate(m[1])) return null;
	let time: string | null = null;
	if (m[2] !== 'x') {
		const h = Number(m[2].slice(0, 2));
		const min = Number(m[2].slice(2));
		if (h > 23 || min > 59) return null;
		time = `${m[2].slice(0, 2)}:${m[2].slice(2)}`;
	}
	const place = parsePlace(m[3]);
	if (!place) return null;
	const settings: ChartSettings = { ...LINK_BASE };
	const link: ShortLink = { date: m[1], time, place, settings };
	for (const t of m[4].split('_').filter(Boolean)) {
		if (t === 'sidereal') settings.zodiac = 'sidereal-lahiri';
		else if (t === 'mean-node') settings.node = 'mean';
		else if ((HOUSES as string[]).includes(t)) settings.houseSystem = t as HouseSystem;
		else {
			const o = t.match(/^utc([+-])(\d{2})(\d{2})$/);
			if (!o || Number(o[2]) > 14 || Number(o[3]) > 59) return null;
			link.offsetMinutes = (o[1] === '-' ? -1 : 1) * (Number(o[2]) * 60 + Number(o[3]));
		}
	}
	return link;
}

/** The full link to a chart. Always the root, never /ru/ or /ja/: whoever opens it sees their own language. */
export const chartUrl = (origin: string, fragment: string) => `${origin}/#${fragment}`;

/** The short "#…" for the chart in a share state (city by GeoNames id, else coordinates and zone). */
export function shareFragment(share: ShareState): string {
	return encodeShort({
		date: share.date,
		time: share.time,
		settings: share.settings,
		offsetMinutes: share.offsetSet ? share.offsetMinutes : undefined,
		place:
			share.placeId !== null
				? { kind: 'id', id: share.placeId, slug: placeSlug(share.placeLabel) }
				: { kind: 'coords', lat: share.lat, lon: share.lon, tz: share.tz }
	});
}
