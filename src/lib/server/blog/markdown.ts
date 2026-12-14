import { Marked, type Token, type Tokens } from 'marked';
import { blockText, inlineText, type Align, type Block, type Inline } from '$lib/content/articleBody';
import { SITE_URL } from '$lib/site';

/** What is wrong with an article, for whoever sent it. */
export interface Problem {
	field: string;
	/** In the body: the line where the paragraph, list or table in question starts. */
	line?: number;
	message: string;
}

/** The owner's rule for all copy (no-long-dashes.test.ts). */
export const LONG_DASH = /[\u2012-\u2015\u2e3a\u2e3b]/;
export const NO_DASHES = 'No long dashes: use a comma, a colon or a full stop.';
const NO_TITLES = 'No titles in links and pictures: leave out the text in quotes after the address.';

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
		if (name) return Object.hasOwn(ENTITIES, name) ? ENTITIES[name] : whole;
		const code = parseInt(dec ?? hex, dec ? 10 : 16);
		return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
	});

/** Something to read: a letter or a digit, not only spaces and marks. */
export const hasWords = (text: string): boolean => /[\p{L}\p{N}]/u.test(text);

/**
 * `https://` addresses and the site's own pages, as a path. Null for anything else. The address is read as a browser
 * does, which drops tabs and takes "//" and a slash with a backslash for the start of another site.
 */
function linkTarget(raw: string): string | null {
	const href = decode(raw).trim();
	if (!/^(https:\/\/|\/)/i.test(href)) return null;
	try {
		const url = new URL(href, SITE_URL);
		if (url.origin !== SITE_URL) return href.startsWith('/') ? null : url.href;
		const path = url.pathname + url.search + url.hash;
		return path.startsWith('//') ? null : path;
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
	const plain = (raw: string): string => {
		const text = decode(raw);
		for (const [code, name] of raw.matchAll(/&([a-zA-Z]+);/g))
			if (!Object.hasOwn(ENTITIES, name)) refuse(`Write the character itself instead of ${code}`);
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
					add(plain(token.text));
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
					const words = inline(token.tokens);
					if (!hasWords(inlineText(words))) refuse('A link needs words: [what it leads to](address).');
					if (token.title) refuse(NO_TITLES);
					if (href) add({ t: 'link', href, c: words });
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

	/** Words only: what is bold or a link in an alt text counts as its words. */
	const altText = (tokens: Token[]): string =>
		tokens
			.map((t) => {
				if (t.type === 'text' || t.type === 'escape') return plain(t.text);
				if (t.type === 'strong' || t.type === 'em' || t.type === 'link') return altText(t.tokens ?? []);
				return inlineText(inline([t]));
			})
			.join('');

	function picture(token: Tokens.Image): Block[] {
		const name = token.href.startsWith(PICTURES) ? token.href.slice(PICTURES.length) : '';
		const size = PICTURE_NAME.exec(name);
		if (!size) {
			refuse(`Pictures must be sent through the API first: ${token.href} is not one of them.`);
			return [];
		}
		if (token.title) refuse(NO_TITLES);
		// The lexer's own reading of the alt text has lost its backslashes, so an escaped "[" would start a link in it.
		const end = token.raw.lastIndexOf('](');
		const alt = altText(end < 0 ? token.tokens : new Marked().Lexer.lexInline(token.raw.slice(2, end))).trim();
		if (!hasWords(alt)) refuse('A picture needs alt text: ![what it shows](address).');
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
				return [];
			case 'def':
				refuse('No footnotes or lists of addresses: put the address in the link itself, [text](address).');
				return [];
			case 'heading': {
				if (token.depth !== 2 && token.depth !== 3)
					refuse('Headings are ## or ###. The title is sent on its own.');
				const words = inline(token.tokens);
				if (!hasWords(inlineText(words))) refuse('A heading needs words.');
				return [{ t: token.depth === 3 ? 'h3' : 'h2', c: words }];
			}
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
				return [token.ordered ? { t: 'ol', start: +token.start, items } : { t: 'ul', items }];
			}
			case 'blockquote':
				return [{ t: 'quote', c: (token.tokens ?? []).flatMap((t) => block(t, true)) }];
			case 'table': {
				const { header, rows, align, raw } = token as Tokens.Table;
				// The lexer drops the cells of a row that go beyond the heading.
				const cells = (row: string) =>
					row
						.trim()
						.replace(/^\||(?<!\\)\|$/g, '')
						.split(/(?<!\\)\|/).length;
				const long = raw
					.trimEnd()
					.split('\n')
					.slice(2)
					.findIndex((row) => cells(row) > header.length);
				if (long >= 0) refuse(`Row ${long + 1} of the table has more cells than its heading.`);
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
	if (!problems.length && !hasWords(blocks.map(blockText).join(' ')))
		problems.push({ field: 'body', message: 'The article has no text.' });
	return { blocks, problems };
}
