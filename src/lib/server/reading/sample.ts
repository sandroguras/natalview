// A canned reading for local development without an API key, so the reading view (loader, sections, end) can be
// seen and tested without calling Claude. Used only by the endpoint in dev mode; never on Vercel.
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
				'On the live site, Claude writes this part from the visitor’s own chart.'
			],
			strengths: ['Curious and quick', 'Warm with the people close to you'],
			watchOut: ['Keeping feelings to yourself']
		},
		{
			heading: 'How you meet the world',
			basis: [{ body: 'mercury', owner: 'none', aspect: 'none', other: 'none' }],
			paragraphs: ['A second sample section, to show the gap between sections and the small turning wheel underneath.'],
			strengths: [],
			watchOut: []
		},
		{
			heading: 'What keeps you going',
			basis: [{ body: 'mars', owner: 'none', aspect: 'none', other: 'none' }],
			paragraphs: ['A third sample section. After it comes the summary, then Copy text, Save as .txt and the other topics.'],
			strengths: [],
			watchOut: []
		}
	],
	summary: 'A sample summary paragraph. The real one ties the whole reading together.'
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
	const named = /Mark every mention[\s\S]*?"⟦A:(.+?)⟧ and ⟦B:(.+?)⟧"/.exec(prompt);
	const reading = named ? pairSample(named[1], named[2]) : SAMPLE;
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
