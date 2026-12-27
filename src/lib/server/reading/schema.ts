// The shape the model must answer in (structured output). 'none' stands in for null, so every field is a plain enum.
import { MAP_PLANETS } from '$lib/astro/lines';
import { ROW_ORDER } from '$lib/astro/types';
import type { ReadingSection } from '$lib/reading/types';
import { GRAHA_ORDER } from '$lib/vedic/types';

const ASPECTS = ['conjunction', 'sextile', 'square', 'trine', 'opposition'];
const strings = { type: 'array', items: { type: 'string' } };

/** The answer's shape with the given choices for a basis item's four fields. */
const readingSchema = (body: string[], owner: string[], aspect: string[], other: string[]) => ({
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
								body: { type: 'string', enum: body },
								owner: { type: 'string', enum: owner },
								aspect: { type: 'string', enum: aspect },
								other: { type: 'string', enum: other }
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
});

export const READING_SCHEMA = readingSchema(
	[...ROW_ORDER],
	['A', 'B', 'none'],
	[...ASPECTS, 'none'],
	[...ROW_ORDER, 'none']
);

/** A Jyotish reading: a basis item is a graha or the lagna, a sign aspect (drishti) or the current period. */
export const VEDIC_READING_SCHEMA = readingSchema(
	[...GRAHA_ORDER, 'lagna'],
	['none'],
	['none', 'drishti', 'period'],
	[...GRAHA_ORDER, 'none']
);

/** A city reading: a basis item is the natal placement of a planet whose line runs near the city. */
export const CITY_READING_SCHEMA = readingSchema([...MAP_PLANETS], ['none'], ['none'], ['none']);

/** A sky reading: a natal placement or aspect ("none"), a planet of the day ("sky", aspect "none") or a transit ("sky", its aspect, the natal point). */
export const SKY_READING_SCHEMA = readingSchema(
	[...ROW_ORDER],
	['sky', 'none'],
	[...ASPECTS, 'none'],
	[...ROW_ORDER, 'none']
);

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

/** A section with every field present and of the right kind. */
export function isSection(x: unknown, schema = READING_SCHEMA): x is ReadingSection {
	const fields = schema.properties.sections.items.properties.basis.items.properties;
	if (typeof x !== 'object' || x === null) return false;
	const s = x as Record<string, unknown>;
	return (
		typeof s.heading === 'string' &&
		Array.isArray(s.basis) &&
		s.basis.every((b) => {
			if (typeof b !== 'object' || b === null) return false;
			return Object.entries(fields).every(([key, field]) => {
				const value = (b as Record<string, unknown>)[key];
				return typeof value === 'string' && field.enum.includes(value);
			});
		}) &&
		isStrings(s.paragraphs) &&
		isStrings(s.strengths) &&
		isStrings(s.watchOut)
	);
}
