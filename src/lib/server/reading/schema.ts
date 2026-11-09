// The shape the model must answer in (structured output). 'none' stands in for null, so every field is a plain enum.
import { ROW_ORDER } from '$lib/astro/types';
import type { ReadingSection } from '$lib/reading/types';

const ASPECTS = ['conjunction', 'sextile', 'square', 'trine', 'opposition'];
const strings = { type: 'array', items: { type: 'string' } };

export const READING_SCHEMA = {
	type: 'object',
	additionalProperties: false,
	required: ['sections', 'summary'],
	properties: {
		sections: {
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['heading', 'basis', 'paragraphs', 'strengths', 'watchOut'],
				properties: {
					heading: { type: 'string' },
					basis: {
						type: 'array',
						items: {
							type: 'object',
							additionalProperties: false,
							required: ['body', 'owner', 'aspect', 'other'],
							properties: {
								body: { type: 'string', enum: [...ROW_ORDER] },
								owner: { type: 'string', enum: ['A', 'B', 'none'] },
								aspect: { type: 'string', enum: [...ASPECTS, 'none'] },
								other: { type: 'string', enum: [...ROW_ORDER, 'none'] }
							}
						}
					},
					paragraphs: strings,
					strengths: strings,
					watchOut: strings
				}
			}
		},
		summary: { type: 'string' }
	}
} as const;

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

/** A section with every field present and of the right kind (values are held to the schema by the API). */
export function isSection(x: unknown): x is ReadingSection {
	if (typeof x !== 'object' || x === null) return false;
	const s = x as Record<string, unknown>;
	return (
		typeof s.heading === 'string' &&
		Array.isArray(s.basis) &&
		s.basis.every((b) => typeof b === 'object' && b !== null && ['body', 'owner', 'aspect', 'other'].every((k) => typeof (b as Record<string, unknown>)[k] === 'string')) &&
		isStrings(s.paragraphs) &&
		isStrings(s.strengths) &&
		isStrings(s.watchOut)
	);
}
