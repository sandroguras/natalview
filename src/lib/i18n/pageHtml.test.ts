import { describe, expect, it } from 'vitest';
import { pageHtml } from './pageHtml';

const SHELL = '<html lang="%lang%"%translate% data-theme="dark"><head>%redirect%</head></html>';

describe('pageHtml', () => {
	it('English root: translatable (visitors whose language we lack can still machine-translate it), with the redirect', () => {
		const html = pageHtml(SHELL, 'en');
		expect(html).toContain('<html lang="en" data-theme="dark">');
		expect(html).toContain('<script>');
		expect(html).not.toContain('notranslate');
	});
	it('a language page is not machine-translated: the visitor chose it, and Chrome’s translator rewrites the live page', () => {
		const html = pageHtml(SHELL, 'uk');
		expect(html).toContain('<html lang="uk" translate="no" data-theme="dark">');
		expect(html).toContain('<meta name="google" content="notranslate">');
		expect(html).not.toContain('<script>');
		expect(html).not.toContain('%');
	});
});
