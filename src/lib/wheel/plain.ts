// Pictures (Download, Share) always show the plain birth chart: the sky ring, its laser line and the dimming come off.
import { PLAIN_VIEWBOX } from './skyRing';

/** The wheel's markup without any `<g data-sky>` group, with the natal viewBox and without the `sky-dim` class. */
export function plainWheelSvg(outerHTML: string): string {
	let s = outerHTML;
	for (let at = s.indexOf('<g data-sky'); at !== -1; at = s.indexOf('<g data-sky')) {
		let depth = 0;
		let i = at;
		do {
			const open = s.indexOf('<g', i + 1);
			const close = s.indexOf('</g>', i + 1);
			if (close === -1) return s;
			if (open !== -1 && open < close && (s[open + 2] === ' ' || s[open + 2] === '>')) {
				depth++;
				i = open;
			} else {
				depth--;
				i = close;
			}
		} while (depth >= 0);
		s = s.slice(0, at) + s.slice(i + 4);
	}
	return s.replace(/^<svg([^>]*?)viewBox="[^"]*"/, `<svg$1viewBox="${PLAIN_VIEWBOX}"`).replace(/^(<svg[^>]*?class="[^"]*?)\s*\bsky-dim\b/, '$1');
}
