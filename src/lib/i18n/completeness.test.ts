// Every language must have every text, none left in English, in the same shape as English.
import { describe, expect, it } from 'vitest';
import { loadTexts } from '$lib/content/placements';
import { loadMeanings } from '$lib/content/meanings';
import en from './messages/en';
import { LOCALES, loadMessages } from './index';

/** Languages whose files exist: a translation is checked as soon as its messages file is added. */
const messageFiles = import.meta.glob('./messages/*.ts');
const READY = LOCALES.filter((l) => `./messages/${l}.ts` in messageFiles);

it('has every language of the site (once all translations are in)', () => {
	expect(READY.length, `missing: ${LOCALES.filter((l) => !READY.includes(l)).join(', ')}`).toBe(LOCALES.length);
});

/** Key paths that may stay the same as English in every language (proper names, symbols, abbreviations). */
const SAME_EVERYWHERE = new Set([
	'form.houseSystems.placidus', 'form.houseSystems.koch', 'form.houseSystems.porphyry',
	'form.houseSystems.regiomontanus', 'form.houseSystems.campanus',
	'bodies.asc', 'bodies.mc', 'form.offsetDst', 'ai.answerIn',
	'vedic.lagna', 'home.vedic',
	// "Taurus (Tanya)": brackets around a name read the same in most languages.
	'pair.named'
]);

/** Key paths under these may stay the same as English in every language (Sanskrit names and chart abbreviations). */
const SAME_EVERYWHERE_UNDER = ['vedic.nakshatras', 'vedic.sanskrit', 'vedic.abbr'];
/** The explainers' facts are numbers or symbols ("12", "24°"), the same in every language. */
const FACT_VALUE = /^faq\.intro\.\w+\.facts\[\d+\]\.value$/;
const sameEverywhere = (path: string) =>
	SAME_EVERYWHERE.has(path) || FACT_VALUE.test(path) || SAME_EVERYWHERE_UNDER.some((p) => path.startsWith(p + '.') || path.startsWith(p + '['));

type Leaf = { path: string; value: string };

/**
 * Functions that need real arguments rather than placeholders: each sample is one call, and what it returns (a text,
 * or an object of texts) is checked like any other text. The Big three summary is called on every wording branch.
 */
const bigSigns = { sun: 'X0', moon: 'X1', asc: 'X2' };
const bigCase = (moved: string[], stayed: string[], depends: string[], timeKnown: boolean, shared: boolean) => [
	{ moved, stayed, depends, timeKnown, shared, signs: bigSigns }
];
const SAMPLES: Record<string, unknown[][]> = {
	'bigThree.summary': [
		...[false, true].flatMap((shared) => [
			bigCase(['sun', 'moon', 'asc'], [], [], true, shared),
			bigCase(['sun', 'moon'], ['asc'], [], true, shared),
			bigCase(['sun'], ['moon', 'asc'], [], true, shared),
			bigCase([], ['sun', 'moon', 'asc'], [], true, shared),
			bigCase(['sun', 'moon'], [], [], false, shared),
			bigCase(['moon'], ['sun'], [], false, shared),
			bigCase([], ['sun', 'moon'], [], false, shared),
			bigCase(['sun'], [], ['moon'], false, shared),
			bigCase([], ['sun'], ['moon'], false, shared),
			bigCase([], [], ['sun', 'moon'], false, shared)
		])
	]
};

/** Every text in a messages object, by key path; functions are called with sample arguments. */
function leaves(obj: unknown, path = ''): Leaf[] {
	if (typeof obj === 'string') return [{ path, value: obj }];
	if (typeof obj === 'function') {
		const samples = SAMPLES[path];
		if (samples) return samples.flatMap((args, i) => leaves((obj as (...a: unknown[]) => unknown)(...args), `${path}(${i})`));
		const f = obj as (...args: unknown[]) => string;
		return [{ path: path + '()', value: f(...Array.from({ length: f.length }, (_, i) => (i === 2 ? true : `X${i}`))) }];
	}
	if (Array.isArray(obj)) return obj.flatMap((v, i) => leaves(v, `${path}[${i}]`));
	return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
}

const enLeaves = leaves(en);

describe.each(READY)('%s', (locale) => {
	it('has every text English has, and nothing else', async () => {
		const m = await loadMessages(locale);
		expect(leaves(m).map((l) => l.path)).toEqual(enLeaves.map((l) => l.path));
	});

	it('has no empty text', async () => {
		const m = await loadMessages(locale);
		for (const l of leaves(m)) if (l.path !== 'ai.answerIn' || locale !== 'en') expect(l.value.trim(), l.path).not.toBe('');
	});

	it.skipIf(locale === 'en')('leaves nothing in English', async () => {
		const m = await loadMessages(locale);
		const file = (await import(`./messages/${locale}.ts`)) as { sameAsEnglish?: string[] };
		const allowed = new Set(file.sameAsEnglish ?? []);
		const english = new Map(enLeaves.map((l) => [l.path, l.value]));
		const left = leaves(m).filter((l) => {
			const path = l.path.replace(/\(\)$/, '');
			return !sameEverywhere(path) && !allowed.has(path) && l.value === english.get(l.path);
		});
		expect(left.map((l) => l.path)).toEqual([]);
	});

	it('has a placement text for every body in every sign', async () => {
		const texts = await loadTexts(locale);
		const enTexts = await loadTexts('en');
		expect(Object.keys(texts.signs).sort()).toEqual(Object.keys(enTexts.signs).sort());
		for (const [body, list] of Object.entries(texts.signs)) {
			expect(list, body).toHaveLength(12);
			for (const t of list!) expect(t.trim(), body).not.toBe('');
		}
	});

	it('has every house and aspect text, in its own words', async () => {
		const texts = await loadMeanings(locale);
		const en = await loadMeanings('en');
		const shape = (t: typeof en) => ({
			houses: Object.fromEntries(Object.entries(t.houses).map(([k, v]) => [k, v!.length])),
			aspectTypes: Object.keys(t.aspectTypes).sort(),
			pairs: Object.fromEntries(Object.entries(t.pairs).map(([k, v]) => [k, v.length]))
		});
		expect(shape(texts)).toEqual(shape(en));
		const flat = (t: typeof en) => [...Object.values(t.houses).flat(), ...Object.values(t.aspectTypes), ...Object.values(t.pairs).flat()] as string[];
		const english = new Set(flat(en));
		for (const t of flat(texts)) {
			expect(t.trim(), t).not.toBe('');
			if (locale !== 'en') expect(english.has(t), t).toBe(false);
		}
	});

	it('keeps buttons and headings short enough for a phone, or has them checked on one', async () => {
		const m = await loadMessages(locale);
		const file = (await import(`./messages/${locale}.ts`)) as { checkedOnPhone?: string[] };
		const checked = new Set(file.checkedOnPhone ?? []);
		const long: string[] = [];
		for (const group of ['buttons', 'headings'] as const) {
			for (const [key, value] of Object.entries(m[group])) {
				const english = (en[group] as Record<string, string>)[key];
				if (value.length > Math.max(english.length * 1.6, english.length + 8) && !checked.has(`${group}.${key}`)) long.push(`${group}.${key}: ${value}`);
			}
		}
		expect(long).toEqual([]);
	});

	it.skipIf(locale !== 'ro')('writes ș and ț with a comma, not a cedilla', async () => {
		const all = JSON.stringify([leaves(await loadMessages(locale)), await loadTexts(locale)]);
		expect(all).not.toMatch(/[ŞşŢţ]/);
	});
});
