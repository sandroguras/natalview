<script lang="ts">
	import { page } from '$app/state';
	import BlogList from '$lib/blog/BlogList.svelte';
	import BlogShell from '$lib/blog/BlogShell.svelte';
	import { AI_GUIDE, type Article } from '$lib/content/blog';

	// The blog's list with more articles than there are yet, made up. "?pinned" pins the third, "?picture" gives the
	// one on top a picture.
	const sample = (heading: string, published: string, tags: Article['tags'], minutes: number): Article => ({
		...AI_GUIDE,
		path: `/blog/${heading.toLowerCase().replace(/\W+/g, '-')}/`,
		heading,
		description: 'A made-up article, here to show how the list looks once there are more of them.',
		published,
		tags,
		minutes
	});
	const pinned = $derived(page.url.searchParams.has('pinned'));
	const pictured = $derived(page.url.searchParams.has('picture'));
	const picture = { src: '/brand/og.jpg', width: 1200, height: 630, alt: 'The site’s own picture' } as const;
	const articles = $derived(
		[
			sample('How to read the lines on an astrocartography map', '2027-01-11', ['Map'], 6),
			sample('What your Rising sign is, and why the hour matters', '2027-01-06', ['Birth chart'], 4),
			sample('Why your sign is different in a Vedic chart', '2026-12-30', ['Vedic', 'Birth chart'], 7),
			sample('How to compare two birth charts', '2026-12-22', ['Match'], 5),
			AI_GUIDE
		].map((a, i): Article => ({
			...a,
			pinned: pinned && i === 2 ? true : undefined,
			picture: pictured ? picture : undefined
		}))
	);
</script>

<svelte:head><title>Blog with sample articles</title></svelte:head>

<BlogShell wide><BlogList {articles} /></BlogShell>
