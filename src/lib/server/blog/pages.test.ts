import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handle } from '../../../hooks.server';
import { load } from '../../../routes/blog/[slug]/+page.server';

const read = vi.hoisted(() => vi.fn());
vi.mock('./site', () => ({ blogStore: () => ({ read }) }));
beforeEach(() => {
	read.mockReset();
	vi.spyOn(console, 'error').mockImplementation(() => {});
});

/** What the page sends, through the hook. `answer` is what SvelteKit makes of the page's data. */
async function visit(slug: string, answer = new Response('data', { status: 200 })) {
	const event = {
		params: { slug },
		locals: {} as App.Locals,
		route: { id: '/blog/[slug]' },
		url: new URL(`https://s.test/blog/${slug}/`)
	};
	let thrown: unknown;
	const response = await handle({
		event,
		resolve: async () => {
			await Promise.resolve(load(event as never)).catch((err) => (thrown = err));
			return answer;
		}
	} as never);
	return { status: response.status, thrown };
}

describe('an article’s page', () => {
	// Its data comes as a 200 with the error inside (SvelteKit). Vercel would save that for an hour.
	it('is a 503 in both its parts while the store is down and the build has no copy', async () => {
		read.mockRejectedValue(new Error('down'));
		expect(await visit('only-in-this-test')).toMatchObject({ status: 503, thrown: { status: 503 } });
	});
	it('is a 404 when the store says there is none', async () => {
		read.mockResolvedValue(null);
		expect(await visit('only-in-this-test')).toMatchObject({ status: 200, thrown: { status: 404 } });
	});
	it('asks the store for nothing that can’t be an address', async () => {
		expect(await visit('..%2Fx')).toMatchObject({ thrown: { status: 404 } });
		expect(read).not.toHaveBeenCalled();
	});
});
