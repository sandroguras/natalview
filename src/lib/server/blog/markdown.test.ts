import { describe, expect, it } from 'vitest';
import { inlineText, readingMinutes } from '$lib/content/articleBody';
import { parseBody } from './markdown';

const ok = (markdown: string) => {
	const { blocks, problems } = parseBody(markdown);
	expect(problems).toEqual([]);
	return blocks;
};
/** "line: message" of every problem. */
const refused = (markdown: string) => parseBody(markdown).problems.map((p) => `${p.line}: ${p.message}`);

describe('parseBody', () => {
	it('reads headings, paragraphs, bold, italic, links and line breaks', () => {
		expect(
			ok('First **bold** and *it*.  \nNext [site](https://example.com/a?b=1&c=2).\n\n## Two\n\n### Three')
		).toEqual([
			{
				t: 'p',
				c: [
					'First ',
					{ t: 'strong', c: ['bold'] },
					' and ',
					{ t: 'em', c: ['it'] },
					'.',
					{ t: 'br' },
					'Next ',
					{ t: 'link', href: 'https://example.com/a?b=1&c=2', c: ['site'] },
					'.'
				]
			},
			{ t: 'h2', c: ['Two'] },
			{ t: 'h3', c: ['Three'] }
		]);
	});
	it('reads lists, also one in another, and where a numbered one starts', () => {
		expect(ok('- one\n- two\n  - in\n\n3. a\n\n   b')).toEqual([
			{
				t: 'ul',
				items: [
					[{ t: 'text', c: ['one'] }],
					[
						{ t: 'text', c: ['two'] },
						{ t: 'ul', items: [[{ t: 'text', c: ['in'] }]] }
					]
				]
			},
			{
				t: 'ol',
				start: 3,
				items: [
					[
						{ t: 'p', c: ['a'] },
						{ t: 'p', c: ['b'] }
					]
				]
			}
		]);
	});
	it('reads tables and quotes', () => {
		expect(ok('| A | B |\n|:--|--:|\n| 1 | **2** |\n\n> Said\n> so')).toEqual([
			{
				t: 'table',
				align: ['left', 'right'],
				head: [['A'], ['B']],
				rows: [[['1'], [{ t: 'strong', c: ['2'] }]]]
			},
			{ t: 'quote', c: [{ t: 'p', c: ['Said\nso'] }] }
		]);
	});
	it('reads a picture of the API that stands on its own, with its size', () => {
		const name = `${'a'.repeat(32)}-1200x800.jpg`;
		expect(
			ok(`Text.

![A *birth* chart](/blog/pictures/${name})`)
		).toEqual([
			{ t: 'p', c: ['Text.'] },
			{ t: 'img', src: `/blog/pictures/${name}`, width: 1200, height: 800, alt: 'A birth chart' }
		]);
		expect(refused(`![](/blog/pictures/${name})`)).toEqual([
			'1: A picture needs alt text: ![what it shows](address).'
		]);
		expect(refused(`Text ![x](/blog/pictures/${name})`)[0]).toMatch(/^1: A picture needs a paragraph of its own/);
		expect(refused('a\n\n![x](https://example.com/x.jpg)')[0]).toMatch(
			/^3: Pictures must be sent through the API first/
		);
		expect(refused('![x](/blog/pictures/../../x.jpg)')[0]).toMatch(/^1: Pictures must be sent/);
	});
	it('shows characters as characters', () => {
		const [p] = ok('Fish &amp; chips, 5 < 6, &#39;so&#x27;, a&nbsp;b, 2 \\* 3');
		expect(p.t === 'p' && inlineText(p.c)).toBe("Fish & chips, 5 < 6, 'so', a b, 2 * 3");
		expect(refused('Q&amp;A &copy; &amp;amp;')).toEqual(['1: Write the character itself instead of &copy;']);
		for (const code of ['&copy;', '&constructor;'])
			expect(refused(`a ${code}`)).toEqual([`1: Write the character itself instead of ${code}`]);
	});
	it('refuses HTML of any kind, with its line', () => {
		expect(refused('Fine.\n\n<script>alert(1)</script>')).toEqual(['3: No HTML: use Markdown only.']);
		expect(refused('One\ntwo <b>three</b>')).toEqual(['1: No HTML: use Markdown only.']);
		expect(refused('> <img src=x onerror=alert(1)>')).toEqual(['1: No HTML: use Markdown only.']);
	});
	it('refuses what is not in the set', () => {
		expect(refused('# Title')[0]).toMatch(/^1: Headings are ## or ###/);
		expect(refused('a\n\n#### Four')[0]).toMatch(/^3: Headings are ## or ###/);
		expect(refused('`x`')[0]).toMatch(/^1: No code/);
		expect(refused('```\nx\n```')[0]).toMatch(/^1: No code/);
		expect(refused('a\n\n---')[0]).toMatch(/^3: No dividing lines/);
		expect(refused('~~x~~')[0]).toMatch(/^1: No struck-out text/);
		expect(refused('- [ ] x')[0]).toMatch(/^1: No checkboxes/);
		expect(refused('> ## x')[0]).toMatch(/^1: Only paragraphs and lists fit in a quote or a list/);
	});
	it('refuses links that lead nowhere good', () => {
		for (const href of [
			'http://example.com',
			'javascript:alert(1)',
			'mailto:a@example.com',
			'//example.com',
			'#part',
			'vedic/',
			'https://',
			'java&#115;cript:x',
			'https://natalview.com//example.com',
			'/&#9;/example.com',
			'/&#10;/example.com',
			'/&#92;example.com'
		])
			expect(refused(`[x](${href})`), href).toHaveLength(1);
		expect(refused('Write to a@example.com')).toHaveLength(1);
	});
	it("turns the site's own full addresses into paths", () => {
		expect(ok('[v](https://natalview.com/vedic/) [h](https://natalview.com)')).toEqual([
			{ t: 'p', c: [{ t: 'link', href: '/vedic/', c: ['v'] }, ' ', { t: 'link', href: '/', c: ['h'] }] }
		]);
	});
	it('finds long dashes, also written as codes, and says where', () => {
		expect(refused('Fine.\n\nOne — two')).toEqual(['3: No long dashes: use a comma, a colon or a full stop.']);
		expect(refused('1990–2000')).toHaveLength(1);
		expect(refused('a &mdash; b')).toHaveLength(1);
		expect(refused('a &#8212; b')).toHaveLength(1);
		expect(refused(`![a – b](/blog/pictures/${'a'.repeat(32)}-1200x800.jpg)`)).toHaveLength(1);
		expect(refused('well-known')).toEqual([]);
	});
	it('never drops a part of the text without a word', () => {
		expect(refused('a\n\n| A | B |\n|---|---|\n| 1 | 2 |\n| 1 | 2 | 3 |')).toEqual([
			'3: Row 2 of the table has more cells than its heading.'
		]);
		expect(ok('| A | B |\n|---|---|\n| 1 \\| 2 | 3 |\nx | y')).toHaveLength(1);
		expect(refused('[x](https://example.com "T")')[0]).toMatch(/^1: No titles/);
		expect(refused('x\n\n[^1]: https://example.com')[0]).toMatch(/^3: No footnotes/);
		expect(ok('0. zero\n1. one')[0]).toMatchObject({ t: 'ol', start: 0 });
	});
	it('needs some text', () => {
		expect(refused('a\n\n##')).toEqual(['3: A heading needs words.']);
		expect(refused('a [](https://example.com)')[0]).toMatch(/^1: A link needs words/);
		expect(parseBody('&nbsp;').problems).toHaveLength(1);
		expect(parseBody(' \n\n').problems).toEqual([{ field: 'body', message: 'The article has no text.' }]);
	});
	it('counts the reading time at 200 words a minute', () => {
		expect(readingMinutes(ok('word '.repeat(500)))).toBe(3);
		expect(readingMinutes(ok('- word\n- word'))).toBe(1);
	});
});
