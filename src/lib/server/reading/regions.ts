import type { ReadingProvider } from '$lib/reading/types';

// Claude availability reviewed 2027-01-02.
// https://www.anthropic.com/legal/supported-regions (including dependencies of supported countries)
const countries = new Set(
	'AD AE AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BZ CA CD CF CG CH CI CL CM CO CR CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IS IT JM JO JP KE KG KH KI KM KN KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VN VU WS ZA ZM ZW'.split(
		' '
	)
);
const dependencies = new Set(
	'AI AS AW AX BL BM BQ BV CC CK CW CX FK FO GF GG GI GL GP GS GU HM IM IO JE KY MF MP MQ MS NC NF NU PF PM PN PR RE SH SJ SX TC TF TK UM VG VI WF YT'.split(
		' '
	)
);

// ISO 3166-2 suffixes. Exclude Crimea (43 and Sevastopol 40), Donetsk (14), Kherson (65),
// Luhansk (09) and Zaporizhzhia (23). Unknown subdivisions must not bypass the restriction.
const ukraine = new Set('05 07 12 18 21 26 30 32 35 46 48 51 53 56 59 61 63 68 71 74 77'.split(' '));

// Explicit exclusions keep malformed or unrecognized geo data away from both providers.
const unsupported = new Set('AF AQ BY CN CU EH HK IR KP MM MO RU SY VE XK YE'.split(' '));
const excludedUkraine = new Set('43 40 14 65 09 23'.split(' '));

export function readingProvider(headers: Headers): ReadingProvider | null {
	const country = headers.get('x-vercel-ip-country') ?? '';
	if (country === 'UA') {
		const region = headers.get('x-vercel-ip-country-region') ?? '';
		if (ukraine.has(region)) return 'claude';
		return excludedUkraine.has(region) ? 'deepseek' : null;
	}
	if (countries.has(country) || dependencies.has(country)) return 'claude';
	return unsupported.has(country) ? 'deepseek' : null;
}
