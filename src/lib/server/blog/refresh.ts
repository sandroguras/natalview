// The blog's pages are saved copies on Vercel (ISR). A change asks Vercel to make them again.
import { createHash } from 'node:crypto';
import { BLOG } from '$lib/content/blog';
import { articlePath } from './record';

/** What Vercel wants to see before it makes a page again. Made from the API's key, so there is one secret to set. */
export const refreshToken = (key: string | undefined): string | undefined =>
	key ? createHash('sha256').update(`blog refresh:${key}`).digest('hex') : undefined;

/**
 * For `export const config` of the pages that show articles. Vercel reads it when the site is built, so a new key
 * needs a new deploy. A refresh can be missed: an hour later the next visit makes the page again.
 */
export const savedPage = { isr: { expiration: 3600, bypassToken: refreshToken(process.env.BLOG_API_KEY) } };

/**
 * Makes the article's page, the list and the sitemap again. `live` is whether the article should be there now. True
 * when every page came back new and as it should be.
 */
export async function refreshPages(
	slug: string,
	live: boolean,
	site: { origin: string; key: string; bypass?: string }
): Promise<boolean> {
	const headers: Record<string, string> = { 'x-prerender-revalidate': refreshToken(site.key) ?? '' };
	// Previews are behind Vercel's login, for this call too.
	if (site.bypass) headers['x-vercel-protection-bypass'] = site.bypass;
	const refresh = async (path: string, status: number) => {
		try {
			const answer = await fetch(site.origin + path, {
				headers,
				redirect: 'manual',
				signal: AbortSignal.timeout(20_000)
			});
			await answer.body?.cancel();
			// An old copy means that Vercel did not take the token.
			const copy = answer.headers.get('x-vercel-cache') ?? '';
			const old = ['HIT', 'STALE', 'PRERENDER'].includes(copy);
			if (answer.status === status && !old) return true;
			console.error('blog: page not refreshed', path, answer.status, copy);
		} catch (err) {
			console.error('blog: page not refreshed', path, (err as Error)?.name);
		}
		return false;
	};
	// Each page has a second part, the data for a visitor who comes from another page of the blog. SvelteKit sends that
	// of a missing page as a 200 too, with the 404 inside.
	const article = articlePath(slug);
	const done = await Promise.all([
		refresh(article, live ? 200 : 404),
		refresh(`${article}__data.json`, 200),
		refresh(BLOG.path, 200),
		refresh(`${BLOG.path}__data.json`, 200),
		refresh('/sitemap.xml', 200)
	]);
	return done.every(Boolean);
}
