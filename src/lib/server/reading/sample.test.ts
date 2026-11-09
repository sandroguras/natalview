import { describe, expect, it } from 'vitest';
import { SectionScanner } from './scanner';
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
