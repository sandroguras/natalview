// Checks the blog API on a real deployment, where the pages are saved copies that a change has to renew:
//   node scripts/blog-check.mjs https://natalview.com
// It asks for the key, sends a made-up article, publishes, corrects and takes it down, and looks at the pages after
// each step. On the live site the article is public for a few seconds. It stays in the store, offline.
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

const base = (process.argv[2] ?? '').replace(/\/$/, '');
if (!/^https?:\/\//.test(base)) {
	console.error('Usage: node scripts/blog-check.mjs https://address-of-the-deployment');
	process.exit(1);
}
/** Asks for a secret. What is typed or pasted is not shown. */
async function secret(name) {
	if (process.env[name]) return process.env[name];
	process.stdout.write(`${name} (stays hidden): `);
	const nowhere = new Writable({ write: (_chunk, _encoding, done) => done() });
	const ask = createInterface({ input: process.stdin, output: nowhere, terminal: true });
	const typed = await ask.question('');
	ask.close();
	process.stdout.write('\n');
	return typed.trim();
}
const key = await secret('BLOG_API_KEY');
// A preview is behind Vercel's login. Project settings, Deployment Protection, Protection Bypass for Automation.
const bypass = base.includes('.vercel.app') ? await secret('VERCEL_AUTOMATION_BYPASS_SECRET') : '';

const open = bypass ? { 'x-vercel-protection-bypass': bypass } : {};
const page = async (path) => {
	const answer = await fetch(base + path, { headers: open, redirect: 'manual' });
	return {
		status: answer.status,
		to: answer.headers.get('location'),
		cache: answer.headers.get('x-vercel-cache'),
		text: await answer.text()
	};
};
const call = async (method, path, body) => {
	const answer = await fetch(`${base}/api/blog/articles${path}`, {
		method,
		headers: { ...open, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
		body: body && JSON.stringify(body)
	});
	const text = await answer.text();
	let read;
	try {
		read = JSON.parse(text);
	} catch {
		read = { message: text.slice(0, 80) };
	}
	return { status: answer.status, ...read };
};
let failed = 0;
const check = (what, ok, seen) => {
	if (!ok) failed++;
	console.log(ok ? 'ok   ' : 'FAIL ', what, ok ? '' : JSON.stringify(seen));
};

const slug = `api-check-${Date.now().toString(36)}`;
const at = `/blog/${slug}/`;
const article = {
	slug,
	title: 'A check of the blog API',
	description: 'A made-up article. It is taken down again at once.',
	body: 'This is a made-up article.\n\n## It has a heading\n\nAnd a second paragraph.',
	tags: ['Map'],
	language: 'en'
};
/** The article's page, the list and the sitemap, asked twice: the second time a saved copy should come. */
async function look(there, title) {
	for (const path of [at, '/blog/', '/sitemap.xml']) await page(path);
	const [own, data, list, sitemap] = await Promise.all([
		page(at),
		page(`${at}__data.json`),
		page('/blog/'),
		page('/sitemap.xml')
	]);
	const note = { status: own.status, to: own.to, cache: own.cache };
	check(`  its page ${there ? 'is there' : 'is "not found"'}`, own.status === (there ? 200 : 404), note);
	if (there)
		check(
			'  its page and its data have the new title',
			own.text.includes(title) && data.text.includes(title),
			note
		);
	check(`  the list ${there ? 'has' : 'does not have'} it`, list.status === 200 && list.text.includes(at) === there, {
		status: list.status,
		cache: list.cache
	});
	check(
		`  the sitemap ${there ? 'has' : 'does not have'} it`,
		sitemap.status === 200 && sitemap.text.includes(at) === there,
		{ status: sitemap.status, cache: sitemap.cache }
	);
	console.log(`      from Vercel's cache: page ${own.cache}, list ${list.cache}, sitemap ${sitemap.cache}`);
}

console.log('Create');
const made = await call('POST', '', article);
check('a draft', made.status === 201, made);
if (made.status !== 201) process.exit(1);
await look(false);
check('the private preview opens', (await page(new URL(made.article.preview).pathname)).status === 200);
const jpeg = readFileSync(new URL('../tests/fixtures/blog-picture.jpg', import.meta.url)).toString('base64');
const pictured = await call('POST', `/${slug}/pictures`, { alt: 'The NatalView name on a night sky', jpeg, top: true });
check('its picture', pictured.status === 200, pictured);

console.log('Publish');
const published = await call('POST', `/${slug}/publish`);
check('answer', published.status === 200, published);
await look(true, article.title);
check('the picture opens', (await page(pictured.picture.src)).status === 200);
// The redirect is in vercel.json, so a local server does not have it.
if (!base.includes('localhost')) {
	const bare = await page(at.slice(0, -1));
	check('the address without its last slash leads to the one with it', bare.status === 308 && bare.to?.endsWith(at), {
		status: bare.status,
		to: bare.to
	});
}

console.log('Correct');
const title = 'A corrected check of the blog API';
const corrected = await call('PUT', `/${slug}`, { ...article, title });
check('answer', corrected.status === 200, corrected);
await look(true, title);

console.log('Take it down');
const down = await call('POST', `/${slug}/unpublish`);
check('answer', down.status === 200, down);
await look(false);

console.log(failed ? `\n${failed} checks failed` : '\nAll good');
process.exit(failed ? 1 : 0);
