const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };

/** The text nodes of an SVG in document order, entities decoded, trimmed, empty ones dropped. */
export function svgTexts(svg: string): string[] {
	return [...svg.matchAll(/>([^<]*)</g)]
		.map((m) => m[1].replace(/&(amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e]).trim())
		.filter((s) => s !== '');
}
