// The shape the model must answer in (structured output). 'none' stands in for null, so every field is a plain enum.
import { MAP_PLANETS } from '$lib/astro/lines';
import { isAsteroid } from '$lib/astro/advanced';
import { ALL_BODIES, ROW_ORDER } from '$lib/astro/types';
import type { ChartPayload, ReadingSection } from '$lib/reading/types';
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

/** `standard`, or the same with just the asteroids these charts have among the bodies. */
function withAsteroids(standard: typeof READING_SCHEMA, owner: string[], charts: ChartPayload[]) {
	const present = new Set(charts.flatMap((c) => c.points.map((p) => p.id)).filter(isAsteroid));
	if (!present.size) return standard;
	const bodies = ALL_BODIES.filter((id) => !isAsteroid(id) || present.has(id));
	return readingSchema(bodies, owner, [...ASPECTS, 'none'], [...bodies, 'none']);
}

/** The schema for a reading of these natal charts. */
export const readingSchemaFor = (...charts: ChartPayload[]) =>
	withAsteroids(READING_SCHEMA, ['A', 'B', 'none'], charts);
/** The schema for a sky reading over this natal chart. */
export const skySchemaFor = (chart: ChartPayload) => withAsteroids(SKY_READING_SCHEMA, ['sky', 'none'], [chart]);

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
