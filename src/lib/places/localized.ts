import type { Locale } from '$lib/i18n/locales';
import { loadCityNames } from '$lib/map/places';
import { shownRegion, type Labelled } from './label';

type Names = Record<string, string>;
const dictionaries = new Map<Locale, Promise<Names>>();

/** Only the language is requested. Missing translations must never block a place lookup. */
export function cityNames(locale: Locale): Promise<Names> {
	const cached = dictionaries.get(locale);
	if (cached) return cached;
	const pending = loadCityNames(locale, (url) => fetch(url, { signal: AbortSignal.timeout(3000) })).catch(() => {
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
		admin1: locale === 'zh' && code === 'CN' ? (regions[region] ?? region) : region
	};
}
