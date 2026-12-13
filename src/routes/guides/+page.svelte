<script lang="ts">
	import { BLOG, GUIDES } from '$lib/content/guides';
	import GuideHead from '$lib/ui/GuideHead.svelte';

	const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
</script>

<GuideHead guide={BLOG} type="website" />

<h1>{BLOG.heading}</h1>
<p class="lede">Plain guides to birth charts: how to get yours right, read it and use it. In English for now.</p>
<ul>
	{#each GUIDES as g (g.path)}
		<li>
			<h2><a href={g.path}>{g.heading}</a></h2>
			<p>{g.description}</p>
			<time datetime={g.published}>{day.format(new Date(g.published))}</time>
		</li>
	{/each}
</ul>

<style>
	p {
		margin: 0;
		line-height: 1.65;
		text-wrap: pretty;
	}
	.lede {
		font-size: 1.0625rem;
	}
	ul {
		margin: 2rem 0 0;
		padding: 0;
		list-style: none;
	}
	/* The whole row is the link's target, a finger's or a mouse's. */
	li {
		position: relative;
		padding: 1.5rem 0;
		border-top: 1px solid var(--line);
	}
	li:last-child {
		padding-bottom: 0;
	}
	h2 {
		margin: 0 0 0.5rem;
		font: 500 1.5rem/1.2 var(--serif);
		text-wrap: balance;
	}
	h2 a {
		color: var(--metal);
		text-decoration: none;
	}
	h2 a::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	li:hover h2 a {
		text-decoration: underline;
		text-underline-offset: 0.15em;
	}
	li p {
		color: var(--dim);
	}
	time {
		display: block;
		margin-top: 0.75rem;
		color: var(--dim);
		font-size: 0.8125rem;
	}
</style>
