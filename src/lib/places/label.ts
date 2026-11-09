import { normalize, sameText } from './normalize';

/**
 * Generic words a first-level region adds around a city's name ("Kyiv City", "Municipality of Monaco",
 * "Novosibirsk Oblast"), already normalized. Longest first, so "urban municipality of" wins over "municipality of".
 */
const PREFIXES = [
	'urban municipality of', 'municipality of', 'capital district of', 'city of', 'state of', 'county of', 'province of',
	'region of', 'borough of', 'land', 'grad', 'opstina', 'municipiul', 'municipio', 'raionul', 'baladiyat', 'greater',
	// Maltese articles: "Il-Mosta", "Tas-Sliema", "Ħal Għaxaq".
	'tas', 'tal', 'hal', 'haz', 'ta', 'il', 'is', 'iz', 'ix', 'in', 'ir', 'id', 'it', 'ic', 'l'
].sort((a, b) => b.length - a.length);
const SUFFIXES = [
	'municipality', 'city municipality', 'city', 'capital city', 'capital district', 'capital', 'autonomous city',
	'autonomous district', 'federal district', 'metropolitan city', 'metropolitan region', 'metropolitan', 'special city',
	'county', 'province', 'region', 'prefecture', 'department', 'district', 'governorate', 'state', 'division',
	'oblast', 'oblysy', 'oblisi', 'voblasc', 'krai', 'kray', 'voivodeship', 'rayon', 'raion', 'rajons', 'mairie',
	'si', 'shi', 'gun', 'd c', 'f d'
].sort((a, b) => b.length - a.length);

/**
 * The region's name without parentheses, case or accents, then each shorter form left as the generic words
 * around it come off: "Ho Chi Minh City (HCMC)" gives "ho chi minh city" and "ho chi minh".
 */
function regionForms(region: string): string[] {
	let s = normalize(region.replace(/\([^)]*\)/g, ' '));
	const forms = [s];
	for (let changed = true; changed; ) {
		changed = false;
		for (const p of PREFIXES) {
			if (s.startsWith(p + ' ')) { s = s.slice(p.length + 1); forms.push(s); changed = true; }
		}
		for (const x of SUFFIXES) {
			if (s.endsWith(' ' + x)) { s = s.slice(0, -x.length - 1); forms.push(s); changed = true; }
		}
	}
	return forms.filter(Boolean);
}

/**
 * True when a first-level region only repeats the city's name, so "Chisinau, Chișinău Municipality" reads as
 * "Chisinau". Only the region loses its generic words: the city keeps its own "City", so Kansas City still shows
 * Kansas or Missouri.
 */
export function regionRepeatsCity(region: string, name: string, alt: readonly string[] = []): boolean {
	const forms = regionForms(region);
	return [name, ...spellings(name, alt)].some((n) => forms.includes(normalize(n)));
}

const squash = (s: string) => normalize(s).replace(/ /g, '');

/**
 * The city's other names that are spellings of its own ("București" for Bucharest, "Baki" for Baku): they start
 * with the same three letters and are about as long. GeoNames also lists region names as a city's other names
 * ("Bahia" for Salvador, "Johor" for Johor Bahru), and those regions must stay.
 */
function spellings(name: string, alt: readonly string[]): string[] {
	const own = squash(name);
	if (own.length < 3) return [];
	return alt.filter((a) => {
		const s = squash(a);
		return s.startsWith(own.slice(0, 3)) && Math.abs(s.length - own.length) <= 2;
	});
}

export interface Labelled {
	name: string;
	admin1: string;
	/** Other spellings of the city, if known. */
	alt?: readonly string[];
}

/** The region worth showing next to the city: empty when there is none or it only repeats the city. */
export function shownRegion(p: Labelled): string {
	return p.admin1 && !regionRepeatsCity(p.admin1, p.name, p.alt) ? p.admin1 : '';
}

/** "City, Region, Country", leaving out empty parts and parts that repeat an earlier one. */
export function placeLabel(p: Labelled, country: string): string {
	const parts: string[] = [];
	for (const x of [p.name, shownRegion(p), country]) {
		if (x && !parts.some((y) => sameText(x, y))) parts.push(x);
	}
	return parts.join(', ');
}
