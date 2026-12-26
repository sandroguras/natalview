// The places endpoint: a city name in, up to five matches out. POST with a JSON body, so a typed birth place never
// lands in a URL (and so in request logs).
import { LOCALE_INFO, isLocale, type Locale } from '$lib/i18n/locales';
import { countryName } from '$lib/places/countryName';
import { cityNames, localizedPlace } from '$lib/places/localized';
import { placeLabel } from '$lib/places/label';
import { loadPlaces, searchPlaces } from '$lib/places/search';
import { authorized, json, logFailure, MAX_BODY_CHARS } from './handle';
import { isObject } from './compute';
import type { ApiPlace } from './types';

export interface ApiPlaceHit extends ApiPlace {
	id: number;
	label: string;
}

const MAX_HITS = 5;
const MAX_QUERY = 100;

export async function findPlaces(q: string, lang: Locale, fetchFn: typeof fetch): Promise<ApiPlaceHit[]> {
	const query = q.trim();
	if (!query) return [];
	const [index, names] = await Promise.all([loadPlaces(query, fetchFn), cityNames(lang, fetchFn)]);
	return searchPlaces(index, query, MAX_HITS).map((hit) => {
		const local = localizedPlace(hit, hit.countryCode, lang, names);
		const label = placeLabel(local, countryName(hit.countryCode, LOCALE_INFO[lang].intl, hit.country));
		// name carries the full label, which is what the chart request's place name is shown as.
		return { id: hit.id, name: label, label, lookupName: local.lookupName, lat: hit.lat, lon: hit.lon, tz: hit.tz };
	});
}

export async function handlePlaces(
	raw: string,
	auth: string | null,
	deps: { key: string; fetchFn: typeof fetch }
): Promise<Response> {
	if (!authorized(auth, deps.key)) return json(401, { error: 'unauthorized' });
	if (raw.length > MAX_BODY_CHARS) return json(400, { error: 'bad_request' });
	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		return json(400, { error: 'bad_request' });
	}
	if (!isObject(body)) return json(400, { error: 'bad_request' });
	const { q, lang } = body;
	if (typeof q !== 'string' || q.length > MAX_QUERY || typeof lang !== 'string' || !isLocale(lang))
		return json(400, { error: 'bad_request' });
	try {
		return json(200, { places: await findPlaces(q, lang, deps.fetchFn) });
	} catch (err) {
		logFailure('places', err);
		return json(500, { error: 'unavailable' });
	}
}
