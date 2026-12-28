import { ZoneId } from '@js-joda/core';
import '@js-joda/timezone';
import { cleanSettings, parseAdvanced } from '$lib/astro/advanced';
import type { ChartSettings } from '$lib/astro/types';

export interface ShareState {
	v: 1;
	date: string;
	time: string | null;
	offsetMinutes: number;
	/**
	 * True when the zone alone can't give the offset: typed by hand, or one of a repeated hour's two. Otherwise the
	 * receiver recomputes it from tz.
	 */
	offsetSet: boolean;
	tz: string;
	placeId: number | null;
	placeLabel: string;
	/** The name used for short links when the displayed label is translated. */
	lookupName?: string;
	lat: number;
	lon: number;
	settings: ChartSettings;
}

const ZODIACS = ['tropical', 'sidereal-lahiri'];
const HOUSES = ['placidus', 'whole-sign', 'koch', 'equal', 'porphyry', 'regiomontanus', 'campanus'];
const NODES = ['true', 'mean'];

function toBase64Url(text: string): string {
	const bytes = new TextEncoder().encode(text);
	let bin = '';
	for (const b of bytes) bin += String.fromCharCode(b);
	return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): string {
	const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
	return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** Encodes chart inputs for the part of a URL after `#` (never sent to the server). */
export function encodeShare(s: ShareState): string {
	return toBase64Url(JSON.stringify({ ...s, settings: cleanSettings(s.settings) }));
}

const validDate = (d: unknown) => {
	if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
	const [y, m, day] = d.split('-').map(Number);
	const dt = new Date(Date.UTC(y, m - 1, day));
	return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === day;
};
const num = (x: unknown, lo: number, hi: number) => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;
export const validZone = (tz: unknown): tz is string => {
	if (typeof tz !== 'string' || tz.length > 64) return false;
	try {
		ZoneId.of(tz);
		return true;
	} catch {
		return false;
	}
};

/** Returns null for anything that is not a complete, valid version-1 state. */
export function decodeShare(fragment: string): ShareState | null {
	try {
		const raw = fragment.replace(/^#/, '');
		if (!raw) return null;
		const o = JSON.parse(fromBase64Url(raw));
		const s = o?.settings;
		const advanced = parseAdvanced(s?.advanced);
		const ok =
			o?.v === 1 &&
			validDate(o.date) &&
			(o.time === null || (typeof o.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(o.time))) &&
			Number.isInteger(o.offsetMinutes) &&
			num(o.offsetMinutes, -840, 840) &&
			(o.offsetSet === undefined || typeof o.offsetSet === 'boolean') &&
			validZone(o.tz) &&
			(o.placeId === null || (Number.isInteger(o.placeId) && o.placeId > 0)) &&
			typeof o.placeLabel === 'string' &&
			o.placeLabel.length < 200 &&
			num(o.lat, -90, 90) &&
			num(o.lon, -180, 180) &&
			ZODIACS.includes(s?.zodiac) &&
			HOUSES.includes(s?.houseSystem) &&
			NODES.includes(s?.node) &&
			(s.advanced === undefined || advanced !== undefined);
		if (!ok) return null;
		return {
			v: 1,
			date: o.date,
			time: o.time,
			offsetMinutes: o.offsetMinutes,
			offsetSet: o.offsetSet === true,
			tz: o.tz,
			placeId: o.placeId,
			placeLabel: o.placeLabel,
			...(typeof o.lookupName === 'string' && o.lookupName.length < 200 ? { lookupName: o.lookupName } : {}),
			lat: o.lat,
			lon: o.lon,
			settings: { zodiac: s.zodiac, houseSystem: s.houseSystem, node: s.node, ...(advanced ? { advanced } : {}) }
		};
	} catch {
		return null;
	}
}
