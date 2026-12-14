// Runs before each build: takes a copy of the published articles that came through the blog API, and of their pictures,
// so that they stay online when the store is down (src/lib/server/blog/articles.ts). When the store can't be read the
// build stops here, and the site that is live stays as it is.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { storeFrom } from '../src/lib/server/blog/store.ts';

const articles = new URL('../src/lib/server/blog/snapshot.json', import.meta.url);
const pictures = new URL('../static/blog/pictures/', import.meta.url);
rmSync(articles, { force: true });
rmSync(pictures, { recursive: true, force: true });

const store = storeFrom(process.env);
if (!store) console.log('blog: no store, only the articles in the code');
else {
	const published = (await store.articles()).filter((r) => r.status === 'published');
	// The secret of an article's preview is of no use to the site.
	writeFileSync(articles, JSON.stringify(published.map(({ previewToken: _, ...record }) => record)));

	const used = new Set(
		published.flatMap((r) =>
			[...`${r.picture?.src ?? ''} ${r.body}`.matchAll(/\/blog\/pictures\/([0-9a-f]{32}-\d+x\d+\.jpg)/g)].map(
				(m) => m[1]
			)
		)
	);
	mkdirSync(pictures, { recursive: true });
	for (const name of used) {
		const bytes = await store.picture(name);
		if (bytes) writeFileSync(new URL(name, pictures), bytes);
		else console.warn(`blog: the store has no picture ${name}`);
	}
	console.log(`blog: copied ${published.length} articles and ${used.size} pictures`);
}
