// fontkit and subset-font ship no types; these cover the little the picture fonts' script and tests use.
declare module 'fontkit' {
	export interface Font {
		familyName: string;
		italicAngle: number;
		'OS/2': { usWeightClass: number };
		getName(key: string): string | null;
		hasGlyphForCodePoint(codePoint: number): boolean;
	}
	export function openSync(path: string): Font;
}

declare module 'subset-font' {
	export default function subsetFont(
		font: Uint8Array,
		text: string,
		options?: { targetFormat?: 'sfnt' | 'woff' | 'woff2'; preserveNameIds?: number[]; variationAxes?: Record<string, number> }
	): Promise<Uint8Array>;
}
