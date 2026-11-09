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

const wait = (ms: number, signal: AbortSignal) =>
	new Promise<void>((resolve) => {
		const t = setTimeout(resolve, ms);
		signal.addEventListener('abort', () => (clearTimeout(t), resolve()), { once: true });
	});

/**
 * The sample as text chunks, paced like a real reading: the first section after a few seconds (so the loader shows),
 * then the rest. `pace` is the delay unit in ms (0 in tests).
 */
export async function* sampleReadingText(signal: AbortSignal, pace = 1000): AsyncIterable<string> {
	const text = JSON.stringify(SAMPLE);
	const cuts = SAMPLE.sections.map((s) => text.indexOf(JSON.stringify(s)) + JSON.stringify(s).length);
	let from = 0;
	for (const [i, cut] of [...cuts, text.length].entries()) {
		await wait(i === 0 ? 6 * pace : 2 * pace, signal);
		if (signal.aborted) return;
		yield text.slice(from, cut);
		from = cut;
	}
}
