import type { Place } from '$lib/form/types';
import { LOCALE_INFO, type Locale } from '$lib/i18n/locales';
import { placeSlug, type ShortPlace } from '$lib/share/short';
import { countryName } from './countryName';
import { placeLabel } from './label';
import { cityNames, localizedPlace } from './localized';
import { loadPlaces } from './search';

/**
 * The place in a short link as a form place, named in the page's language. Coordinates need no lookup; a city
 * is found in its shard by id. null when the shard cannot load or no longer holds that id.
 */
export async function resolveSharedPlace(p: ShortPlace, locale: Locale): Promise<Place | null> {
	if (p.kind === 'coords')
		return { id: null, label: `${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`, lat: p.lat, lon: p.lon, tz: p.tz };
	try {
		const [index, names] = await Promise.all([loadPlaces(p.slug), cityNames(locale)]);
		const row = index.rows.find((r) => r.id === p.id);
		if (!row) return null;
		const alsoKnownAs = row.alt.find((a) => placeSlug(a) === p.slug);
		const local = localizedPlace({ ...row, alsoKnownAs }, row.country, locale, names);
		const label = placeLabel(
			local,
			countryName(row.country, LOCALE_INFO[locale].intl, index.countries[row.country] ?? row.country)
		);
		return { id: row.id, lookupName: local.lookupName, label, lat: row.lat, lon: row.lon, tz: row.tz };
	} catch {
		return null;
	}
}
