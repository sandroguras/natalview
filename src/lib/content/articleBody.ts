/**
 * The text of an article that came through the blog API: a tree of the few elements an article may have. The server
 * makes it from Markdown (src/lib/server/blog/markdown.ts) and ArticleBody.svelte draws it, so no HTML is ever passed on.
 */
export type Inline =
	string | { t: 'strong' | 'em'; c: Inline[] } | { t: 'link'; href: string; c: Inline[] } | { t: 'br' };

export type Align = 'left' | 'center' | 'right' | null;

export type Block =
	| { t: 'h2' | 'h3' | 'p' | 'text'; c: Inline[] }
	| { t: 'ul'; items: Block[][] }
	| { t: 'ol'; start: number; items: Block[][] }
	| { t: 'quote'; c: Block[] }
	| { t: 'table'; align: Align[]; head: Inline[][]; rows: Inline[][][] }
	| { t: 'img'; src: `/blog/pictures/${string}.jpg`; width: number; height: number; alt: string };

/** The words of a line, without its marks. */
export const inlineText = (parts: readonly Inline[]): string =>
	parts.map((p) => (typeof p === 'string' ? p : p.t === 'br' ? ' ' : inlineText(p.c))).join('');

/** The words of a piece of the article. A picture has none. */
export function blockText(block: Block): string {
	switch (block.t) {
		case 'ul':
		case 'ol':
			return block.items.flat().map(blockText).join(' ');
		case 'quote':
			return block.c.map(blockText).join(' ');
		case 'table':
			return [block.head, ...block.rows].flat().map(inlineText).join(' ');
		case 'img':
			return '';
		default:
			return inlineText(block.c);
	}
}

/** Reading time at 200 words a minute, as for the articles in the code (blog.test.ts). */
export function readingMinutes(blocks: readonly Block[]): number {
	const words = blocks.map(blockText).join(' ').split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.round(words / 200));
}
