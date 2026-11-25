import type { LineKind, MapPlanet } from '$lib/astro/lines';
import type { Locale } from '$lib/i18n/locales';

/** What each line brings, `<planet>-<kind>` → a short phrase (under a city's reason); one file per language in $lib/content/astro. */
export type LineTexts = Record<string, string>;

const files = import.meta.glob<{ default: LineTexts }>('../content/astro/*.json');

/** The line meanings for a language; English when that language has none yet. */
export async function loadLineTexts(locale: Locale): Promise<LineTexts> {
	const load = files[`../content/astro/${locale}.json`] ?? files['../content/astro/en.json'];
	return (await load()).default;
}

export const lineKey = (planet: MapPlanet, kind: LineKind) => `${planet}-${kind}`;
