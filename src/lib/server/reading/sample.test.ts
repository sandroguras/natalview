import { describe, expect, it } from 'vitest';
import { SectionScanner } from './scanner';
import { RULE_LENGTH_SHORT } from './prompt';
import { sampleReadingText } from './sample';

describe('sampleReadingText (local development without a key)', () => {
	it('streams a complete reading in several pieces', async () => {
		const scanner = new SectionScanner();
		const chunks: string[] = [];
		for await (const c of sampleReadingText(new AbortController().signal, 0)) {
			chunks.push(c);
			scanner.push(c);
		}
		expect(chunks.length).toBeGreaterThan(3);
		const reading = scanner.finish();
		expect(reading?.sections.length).toBeGreaterThanOrEqual(3);
		expect(reading?.summary).toBeTruthy();
		expect(chunks.join('')).not.toMatch(/—|–/);
	});

	it('plays 2 sections and the summary when the prompt carries the short rule', async () => {
		const scanner = new SectionScanner();
		for await (const c of sampleReadingText(new AbortController().signal, 0, `rules\n${RULE_LENGTH_SHORT}\nmore`)) scanner.push(c);
		const reading = scanner.finish();
		expect(reading?.sections).toHaveLength(2);
		expect(reading?.summary).toBeTruthy();
	});

	it('stops when aborted', async () => {
		const ac = new AbortController();
		const chunks: string[] = [];
		for await (const c of sampleReadingText(ac.signal, 0)) {
			chunks.push(c);
			ac.abort();
		}
		expect(chunks).toHaveLength(1);
	});
});
