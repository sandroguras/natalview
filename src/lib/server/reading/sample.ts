// A canned reading for local development without an API key, so the reading view (loader, sections, end) can be
// seen and tested without calling DeepSeek. Used only by the endpoint in dev mode; never on Vercel.
import type { Reading } from '$lib/reading/types';

const SAMPLE: Reading = {
	sections: [
		{
			heading: 'A quick mind with a soft centre',
			basis: [
				{ body: 'sun', owner: 'none', aspect: 'none', other: 'none' },
				{ body: 'moon', owner: 'none', aspect: 'none', other: 'none' }
			],
			paragraphs: [
				'This is a sample reading, shown only on a local copy of the site without an API key. It lets you see how a reading arrives, section by section.',
				'On the live site, DeepSeek writes this part from the visitor’s own chart.'
			],
			strengths: ['Curious and quick', 'Warm with the people close to you'],
			watchOut: ['Keeping feelings to yourself']
		},
		{
			heading: 'How you meet the world',
			basis: [{ body: 'mercury', owner: 'none', aspect: 'none', other: 'none' }],
			paragraphs: [
				'A second sample section, to show the gap between sections and the small turning wheel underneath.'
			],
			strengths: [],
			watchOut: []
		},
		{
			heading: 'What keeps you going',
			basis: [{ body: 'mars', owner: 'none', aspect: 'none', other: 'none' }],
			paragraphs: [
				'A third sample section. After it comes the summary, then Copy text, Save as .txt and the other topics.'
			],
			strengths: [],
			watchOut: []
		}
	],
	summary: 'A sample summary paragraph. The real one ties the whole reading together.'
};

/** A question's sample answer: one section and a short summary; about a saved person by `name`, marked as asked. */
const questionSample = (name: string | null): Reading => {
	const who = name ? `⟦A:${name}⟧` : 'you';
	return {
		sections: [
			{
				heading: 'What the chart says about this',
				basis: [
					{ body: 'moon', owner: 'none', aspect: 'none', other: 'none' },
					{ body: 'venus', owner: 'none', aspect: 'none', other: 'none' }
				],
				paragraphs: [
					`This is a sample answer, shown only on a local copy of the site without an API key. On the live site, DeepSeek answers the question from the chart, about ${who}.`,
					'A second short paragraph, so the length of a real answer can be seen.'
				],
				strengths: [],
				watchOut: []
			}
		],
		summary: `A sample summary: the plain answer in a sentence or two, about ${who}.`
	};
};

/**
 * A pair sample with the people's mentions marked, as the site asks the model to (⟦A:…⟧, ⟦B:…⟧), so the names of
 * saved people can be seen in place without an API key. `a` and `b` are the pair's Sun-sign names from the prompt.
 */
const pairSample = (a: string, b: string): Reading => ({
	sections: [
		{
			heading: 'Two different rhythms',
			basis: [
				{ body: 'sun', owner: 'A', aspect: 'none', other: 'none' },
				{ body: 'sun', owner: 'B', aspect: 'none', other: 'none' }
			],
			paragraphs: [
				`This is a sample pair reading, shown only on a local copy without an API key. ⟦A:${a}⟧ tends to take things slowly, while ⟦B:${b}⟧ likes to keep moving. ⟦A:${a}⟧ brings calm.`,
				`Here ⟦B:${b}⟧ comes first and ⟦A:${a}⟧ second, to show that each paragraph names them again.`
			],
			strengths: [`⟦A:${a}⟧ steadies ⟦B:${b}⟧`],
			watchOut: [`⟦B:${b}⟧ rushing ⟦A:${a}⟧`]
		}
	],
	summary: `A sample summary: ⟦A:${a}⟧ and ⟦B:${b}⟧ balance each other.`
});

/** A saved person's single-chart sample, about them by their Sun sign with each mention marked (⟦A:…⟧). */
const personSample = (a: string): Reading => ({
	sections: [
		{
			heading: 'A steady heart',
			basis: [{ body: 'sun', owner: 'none', aspect: 'none', other: 'none' }],
			paragraphs: [
				`This is a sample reading of a saved person's chart, shown only on a local copy without an API key. ⟦A:${a}⟧ takes things slowly and means what they say.`,
				`⟦A:${a}⟧'s Moon looks for comfort, and ⟦A:${a}⟧ shows care through small acts.`
			],
			strengths: [`⟦A:${a}⟧ keeps promises`],
			watchOut: []
		}
	],
	summary: `A sample summary: ⟦A:${a}⟧ is steady and warm.`
});

/** A city reading's sample: the city as the prompt names it, its basis the natal planets of its lines. */
const citySample = (city: string): Reading => ({
	sections: [
		{
			heading: 'What this city brings forward',
			basis: [{ body: 'venus', owner: 'none', aspect: 'none', other: 'none' }],
			paragraphs: [
				`This is a sample city reading of ${city}, shown only on a local copy of the site without an API key. On the live site, DeepSeek writes it from the lines near the city and the visitor's own chart.`,
				'A second short paragraph, so the length of a real section can be seen.'
			],
			strengths: ['Ease with people', 'A warmer pace'],
			watchOut: []
		},
		{
			heading: 'The quieter background',
			basis: [{ body: 'jupiter', owner: 'none', aspect: 'none', other: 'none' }],
			paragraphs: ['A second sample section, for a line further away.'],
			strengths: [],
			watchOut: ['Expecting too much at once']
		}
	],
	summary: `A sample summary of ${city}: what the lines there bring together.`
});

const wait = (ms: number, signal: AbortSignal) =>
	new Promise<void>((resolve) => {
		const t = setTimeout(resolve, ms);
		signal.addEventListener('abort', () => (clearTimeout(t), resolve()), { once: true });
	});

/**
 * The sample as text chunks, paced like a real reading: the first section after a few seconds (so the loader shows),
 * then the rest. `pace` is the delay unit in ms (0 in tests).
 */
export async function* sampleReadingText(signal: AbortSignal, pace = 1000, prompt = ''): AsyncIterable<string> {
	// A pair prompt that asks for marks gets the pair sample, with the names it gives the two people.
	// A saved person's single chart gets its own, with the name it gives them.
	const named = /Mark every mention[\s\S]*?"⟦A:(.+?)⟧ and ⟦B:(.+?)⟧"/.exec(prompt);
	const one = named ? null : /Mark every mention[\s\S]*?"⟦A:(.+?)⟧"/.exec(prompt);
	// A question (its prompt ends with the visitor's words in a <question> tag) gets a short one-section answer.
	const question = prompt.includes('\n<question>\n');
	// A city reading names its city under THE CITY.
	const city = /\nTHE CITY\n([^,\n]+)/.exec(prompt);
	const reading = city
		? citySample(city[1])
		: question
			? questionSample(one?.[1] ?? null)
			: named
				? pairSample(named[1], named[2])
				: one
					? personSample(one[1])
					: SAMPLE;
	const text = JSON.stringify(reading);
	const cuts = reading.sections.map((s) => text.indexOf(JSON.stringify(s)) + JSON.stringify(s).length);
	let from = 0;
	for (const [i, cut] of [...cuts, text.length].entries()) {
		await wait(i === 0 ? 6 * pace : 2 * pace, signal);
		if (signal.aborted) return;
		yield text.slice(from, cut);
		from = cut;
	}
}
