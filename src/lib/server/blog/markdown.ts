import { Marked, type Token, type Tokens } from 'marked';
import { inlineText, type Align, type Block, type Inline } from '$lib/content/articleBody';
import { SITE_URL } from '$lib/site';

/** What is wrong with an article, for whoever sent it. */
export interface Problem {
	field: string;
	/** In the body: the line where the paragraph, list or table in question starts. */
	line?: number;
	message: string;
}

/** The owner's rule for all copy (no-long-dashes.test.ts). */
export const LONG_DASH = /[\u2013\u2014\u2015]/;
export const NO_DASHES = 'No long dashes: use a comma, a colon or a full stop.';

/** A picture the API stored: the start of its SHA-256 and its size. */
export const PICTURE_NAME = /^[0-9a-f]{32}-(\d{2,5})x(\d{2,5})\.jpg$/;
export const PICTURES = '/blog/pictures/';

const ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: '\u00a0',
	ndash: '\u2013',
	mdash: '\u2014',
	hellip: '\u2026',
	lsquo: '\u2018',
	rsquo: '’',
	ldquo: '\u201c',
	rdquo: '\u201d',
	deg: '°'
};
/** The lexer leaves "&amp;" as written, for a browser to read. Here text is drawn as text, so it is read now. */
const decode = (text: string): string =>
	text.replace(/&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([a-zA-Z]+));/g, (whole, dec, hex, name) => {
		if (name) return ENTITIES[name] ?? whole;
		const code = parseInt(dec ?? hex, dec ? 10 : 16);
		return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
	});

/** `https://` addresses and the site's own pages, as a path. Null for anything else. */
function linkTarget(raw: string): string | null {
	const href = decode(raw).trim();
	if (/^\/(?![/\\])/.test(href)) return href;
	if (!/^https:\/\//i.test(href)) return null;
	try {
		const url = new URL(href);
		return url.origin === SITE_URL ? url.pathname + url.search + url.hash : url.href;
	} catch {
		return null;
	}
}

/** Reads the Markdown of an article. Whatever is not in the set of `Block` and `Inline` is a problem, never dropped. */
export function parseBody(markdown: string): { blocks: Block[]; problems: Problem[] } {
	const problems: Problem[] = [];
	let line = 1;
	/** Each kind of problem once per line: a paragraph with ten tags needs one message. */
	const refuse = (message: string) => {
		if (!problems.some((p) => p.line === line && p.message === message))
			problems.push({ field: 'body', line, message });
	};
	const plain = (text: string): string => {
		if (LONG_DASH.test(text)) refuse(NO_DASHES);
		return text;
	};

	function inline(tokens: Token[] | undefined): Inline[] {
		const out: Inline[] = [];
		const add = (part: Inline) => {
			const last = out.length - 1;
			if (typeof part === 'string' && typeof out[last] === 'string') out[last] += part;
			else if (part !== '') out.push(part);
		};
		for (const token of tokens ?? []) {
			switch (token.type) {
				case 'text':
					add(plain(decode(token.text)));
					break;
				case 'escape':
					add(plain(token.text));
					break;
				case 'strong':
				case 'em':
					add({ t: token.type, c: inline(token.tokens) });
					break;
				case 'br':
					add({ t: 'br' });
					break;
				case 'link': {
					const href = linkTarget(token.href);
					if (href) add({ t: 'link', href, c: inline(token.tokens) });
					else
						refuse(
							`This link is not allowed: ${token.href}. Use an https:// address, or a page of this site such as /vedic/.`
						);
					break;
				}
				case 'image':
					refuse('A picture needs a paragraph of its own, with an empty line before and after it.');
					break;
				case 'html':
					refuse('No HTML: use Markdown only.');
					break;
				case 'codespan':
					refuse('No code: write it as text, in bold or in quotes.');
					break;
				case 'del':
					refuse('No struck-out text.');
					break;
				case 'checkbox':
					refuse('No checkboxes: use a plain list.');
					break;
				default:
					refuse(`Not allowed in an article: ${token.type}.`);
			}
		}
		return out;
	}

	function picture(token: Tokens.Image): Block[] {
		const name = token.href.startsWith(PICTURES) ? token.href.slice(PICTURES.length) : '';
		const size = PICTURE_NAME.exec(name);
		if (!size) {
			refuse(`Pictures must be sent through the API first: ${token.href} is not one of them.`);
			return [];
		}
		const alt = inlineText(inline(token.tokens)).trim();
		if (!alt) refuse('A picture needs alt text: ![what it shows](address).');
		return [{ t: 'img', src: `/blog/pictures/${name.slice(0, -4)}.jpg`, width: +size[1], height: +size[2], alt }];
	}

	/** `nested`: in a quote or a list, where only paragraphs and lists fit. */
	function block(token: Token, nested: boolean): Block[] {
		if (nested && ['heading', 'table', 'blockquote'].includes(token.type)) {
			refuse('Only paragraphs and lists fit in a quote or a list.');
			return [];
		}
		switch (token.type) {
			case 'space':
			case 'def':
				return [];
			case 'heading':
				if (token.depth !== 2 && token.depth !== 3)
					refuse('Headings are ## or ###. The title is sent on its own.');
				return [{ t: token.depth === 3 ? 'h3' : 'h2', c: inline(token.tokens) }];
			case 'paragraph': {
				const tokens = token.tokens ?? [];
				if (!nested && tokens.length === 1 && tokens[0].type === 'image')
					return picture(tokens[0] as Tokens.Image);
				return [{ t: 'p', c: inline(tokens) }];
			}
			case 'text':
				return [{ t: 'text', c: inline(token.tokens ?? [token]) }];
			case 'list': {
				const items = (token as Tokens.List).items.map((item) => item.tokens.flatMap((t) => block(t, true)));
				return [token.ordered ? { t: 'ol', start: +token.start || 1, items } : { t: 'ul', items }];
			}
			case 'blockquote':
				return [{ t: 'quote', c: (token.tokens ?? []).flatMap((t) => block(t, true)) }];
			case 'table': {
				const { header, rows, align } = token as Tokens.Table;
				return [
					{
						t: 'table',
						align: align.map((a): Align => a),
						head: header.map((cell) => inline(cell.tokens)),
						rows: rows.map((row) => row.map((cell) => inline(cell.tokens)))
					}
				];
			}
			case 'code':
				refuse('No code: write it as text, in bold or in quotes.');
				return [];
			case 'hr':
				refuse('No dividing lines: start a new heading instead.');
				return [];
			default:
				inline([token]);
				return [];
		}
	}

	const blocks: Block[] = [];
	for (const token of new Marked().lexer(markdown)) {
		blocks.push(...block(token, false));
		line += token.raw.split('\n').length - 1;
	}
	if (!problems.length && !blocks.some((b) => b.t !== 'img'))
		problems.push({ field: 'body', message: 'The article has no text.' });
	return { blocks, problems };
}
