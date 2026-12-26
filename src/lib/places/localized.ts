import type { Locale } from '$lib/i18n/locales';
import { loadCityNames } from '$lib/map/places';
import { shownRegion, type Labelled } from './label';

type Names = Record<string, string>;
const dictionaries = new Map<Locale, Promise<Names>>();

const retryNamesAt = new Map<Locale, number>();

/** Only the language is requested. Missing translations must never block a place lookup. */
export function cityNames(locale: Locale, fetchFn: typeof fetch = fetch): Promise<Names> {
	if ((retryNamesAt.get(locale) ?? 0) > Date.now()) return Promise.resolve({});
	const cached = dictionaries.get(locale);
	if (cached) return cached;
	const pending = loadCityNames(locale, (url) => fetchFn(url, { signal: AbortSignal.timeout(3000) })).catch(() => {
		retryNamesAt.set(locale, Date.now() + 10000);
		dictionaries.delete(locale);
		return {};
	});
	dictionaries.set(locale, pending);
	return pending;
}

// First-level regions as spelled in the GeoNames shards.
const regions: Names = {
	Xinjiang: '新疆',
	Chongqing: '重庆',
	Shanxi: '山西',
	Gansu: '甘肃',
	Ningxia: '宁夏',
	Shaanxi: '陕西',
	Hainan: '海南',
	Yunnan: '云南',
	Guangdong: '广东',
	Sichuan: '四川',
	Henan: '河南',
	Hebei: '河北',
	Zhejiang: '浙江',
	Anhui: '安徽',
	Hunan: '湖南',
	Fujian: '福建',
	'Inner Mongolia': '内蒙古',
	Jilin: '吉林',
	Guangxi: '广西',
	Beijing: '北京',
	Tibet: '西藏',
	Qinghai: '青海',
	Shandong: '山东',
	Hubei: '湖北',
	Tianjin: '天津',
	Liaoning: '辽宁',
	Heilongjiang: '黑龙江',
	Jiangsu: '江苏',
	Guizhou: '贵州',
	Jiangxi: '江西',
	Shanghai: '上海'
};

const germanRegions: Names = {
	Bavaria: 'Bayern',
	'North Rhine-Westphalia': 'Nordrhein-Westfalen',
	'Lower Saxony': 'Niedersachsen',
	Hesse: 'Hessen',
	Saxony: 'Sachsen',
	'Saxony-Anhalt': 'Sachsen-Anhalt',
	'Rhineland-Palatinate': 'Rheinland-Pfalz',
	Thuringia: 'Thüringen'
};
const polishRegions: Names = {
	Mazovia: 'Mazowsze',
	'Lower Silesia': 'Dolny Śląsk',
	'Greater Poland': 'Wielkopolska',
	'Lesser Poland': 'Małopolska',
	Silesia: 'Śląsk',
	Pomerania: 'Pomorze',
	'West Pomerania': 'Pomorze Zachodnie',
	'Warmia-Masuria': 'Warmia i Mazury',
	Subcarpathia: 'Podkarpacie'
};

const england: Record<Locale, string> = {
	en: 'England',
	de: 'England',
	fr: 'Angleterre',
	it: 'Inghilterra',
	es: 'Inglaterra',
	pt: 'Inglaterra',
	ro: 'Anglia',
	pl: 'Anglia',
	tr: 'İngiltere',
	ru: 'Англия',
	uk: 'Англія',
	zh: '英格兰',
	ja: 'イングランド'
};

function regionName(region: string, code: string, locale: Locale): string {
	if (code === 'GB' && region === 'England') return england[locale];
	if (code === 'CN' && locale === 'zh') return regions[region] ?? region;
	if (code === 'PL' && locale === 'pl') return polishRegions[region] ?? region;
	if (code === 'DE' && locale === 'de') return germanRegions[region] ?? region;
	return region;
}

/** Resolve region duplicates before replacing the city's canonical spelling. For smaller towns
 * outside the map dictionary keep the matched local spelling, never a historic name. */
export function localizedPlace(
	p: Labelled & { id: number; alsoKnownAs?: string | null },
	code: string,
	locale: Locale,
	names: Names
): Labelled & { lookupName: string } {
	const region = shownRegion(p);
	const localScript = (locale === 'zh' && code === 'CN') || (locale === 'ja' && code === 'JP');
	const alias =
		localScript &&
		p.alsoKnownAs &&
		/^[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}ー]+$/u.test(p.alsoKnownAs)
			? p.alsoKnownAs
			: p.name;
	return {
		name: names[p.id] ?? alias,
		// The matched spelling also identifies the CJK shard for a town missing from the dictionary.
		lookupName: names[p.id] ? p.name : alias,
		admin1: regionName(region, code, locale)
	};
}
