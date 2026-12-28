import type { AspectType, BodyId, Element, Mode } from './types';

const VS = '︎';

/** English names, used where text must stay English (the chart data block for an AI). The interface uses messages. */
export const SIGN_NAMES_EN = [
	'Aries',
	'Taurus',
	'Gemini',
	'Cancer',
	'Leo',
	'Virgo',
	'Libra',
	'Scorpio',
	'Sagittarius',
	'Capricorn',
	'Aquarius',
	'Pisces'
];
export const SIGN_GLYPHS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map((g) => g + VS);

export const BODY_NAMES_EN: Record<BodyId, string> = {
	sun: 'Sun',
	moon: 'Moon',
	mercury: 'Mercury',
	venus: 'Venus',
	mars: 'Mars',
	jupiter: 'Jupiter',
	saturn: 'Saturn',
	uranus: 'Uranus',
	neptune: 'Neptune',
	pluto: 'Pluto',
	node: 'Node',
	lilith: 'Lilith',
	chiron: 'Chiron',
	ceres: 'Ceres',
	pallas: 'Pallas',
	juno: 'Juno',
	vesta: 'Vesta',
	fortune: 'Fortune',
	vertex: 'Vertex',
	asc: 'ASC',
	mc: 'MC'
};

/** Text glyphs; `isText` ones are letters rather than symbols. */
export const BODY_GLYPHS: Record<BodyId, { glyph: string; isText: boolean }> = {
	sun: { glyph: '☉' + VS, isText: false },
	moon: { glyph: '☽' + VS, isText: false },
	mercury: { glyph: '☿' + VS, isText: false },
	venus: { glyph: '♀' + VS, isText: false },
	mars: { glyph: '♂' + VS, isText: false },
	jupiter: { glyph: '♃' + VS, isText: false },
	saturn: { glyph: '♄' + VS, isText: false },
	uranus: { glyph: '♅' + VS, isText: false },
	neptune: { glyph: '♆' + VS, isText: false },
	pluto: { glyph: '♇' + VS, isText: false },
	node: { glyph: '☊' + VS, isText: false },
	lilith: { glyph: '⚸' + VS, isText: false },
	chiron: { glyph: '⚷' + VS, isText: false },
	fortune: { glyph: '⊗' + VS, isText: false },
	ceres: { glyph: '⚳' + VS, isText: false },
	pallas: { glyph: '⚴' + VS, isText: false },
	juno: { glyph: '⚵' + VS, isText: false },
	vesta: { glyph: '⚶' + VS, isText: false },
	vertex: { glyph: 'Vx', isText: true },
	asc: { glyph: 'AC', isText: true },
	mc: { glyph: 'MC', isText: true }
};

export const ASPECT_GLYPHS: Record<AspectType, string> = {
	conjunction: '☌' + VS,
	sextile: '⚹' + VS,
	square: '□' + VS,
	trine: '△' + VS,
	opposition: '☍' + VS
};
export const ASPECT_TONE: Record<AspectType, 'neut' | 'soft' | 'hard'> = {
	conjunction: 'neut',
	sextile: 'soft',
	square: 'hard',
	trine: 'soft',
	opposition: 'hard'
};

const ELEMENTS: Element[] = ['fire', 'earth', 'air', 'water'];
const MODES: Mode[] = ['cardinal', 'fixed', 'mutable'];
export const elementOf = (sign: number): Element => ELEMENTS[sign % 4];
export const modeOf = (sign: number): Mode => MODES[sign % 3];
