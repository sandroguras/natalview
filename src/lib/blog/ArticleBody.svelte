<script lang="ts">
	import type { Block, Inline } from '$lib/content/articleBody';
	import { SITE_PAGES, pagePath } from '$lib/i18n/locales';
	import { toolLink } from './toolLink';

	/** The text of an article that came through the blog API. Its look is ArticleFrame's, as for those in the code. */
	let { blocks }: { blocks: readonly Block[] } = $props();

	/** Each main heading starts a section. What comes before the first one is the introduction. */
	const parts = $derived.by(() => {
		const all: Block[][] = [[]];
		for (const block of blocks) {
			if (block.t === 'h2') all.push([]);
			all[all.length - 1].push(block);
		}
		return all;
	});

	/** Links to the tools and the site's other pages load their page. Those inside the blog change only the text. */
	function link(href: string) {
		const tool = SITE_PAGES.find((page) => pagePath('en', page) === href);
		if (tool) return toolLink(tool);
		return href.startsWith('/') && !href.startsWith('/blog/') ? { href, 'data-sveltekit-reload': '' } : { href };
	}
</script>

{#snippet line(content: Inline[])}
	{#each content as part}{#if typeof part === 'string'}{part}{:else if part.t === 'br'}<br
			/>{:else if part.t === 'strong'}<strong>{@render line(part.c)}</strong>{:else if part.t === 'em'}<em>
				{@render line(part.c)}
			</em>{:else if part.t === 'link'}<a {...link(part.href)}>{@render line(part.c)}</a>{/if}{/each}
{/snippet}

{#snippet items(list: Block[][])}
	{#each list as item}<li>{@render content(item)}</li>{/each}
{/snippet}

{#snippet content(list: Block[], lede = false)}
	{#each list as block, i}
		{#if block.t === 'p'}
			<p class={lede && i === 0 ? 'lede' : undefined}>{@render line(block.c)}</p>
		{:else if block.t === 'text'}
			{@render line(block.c)}
		{:else if block.t === 'h2'}
			<h2>{@render line(block.c)}</h2>
		{:else if block.t === 'h3'}
			<h3>{@render line(block.c)}</h3>
		{:else if block.t === 'ul'}
			<ul>{@render items(block.items)}</ul>
		{:else if block.t === 'ol'}
			<ol start={block.start}>{@render items(block.items)}</ol>
		{:else if block.t === 'quote'}
			<blockquote>{@render content(block.c)}</blockquote>
		{:else if block.t === 'img'}
			<img src={block.src} width={block.width} height={block.height} alt={block.alt} loading="lazy" />
		{:else if block.t === 'table'}
			<div class="table">
				<table>
					<thead>
						<tr>
							{#each block.head as cell, n}
								<th scope="col" style:text-align={block.align[n]}>{@render line(cell)}</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						{#each block.rows as row}
							<tr>
								{#each row as cell, n}
									<td style:text-align={block.align[n]}>{@render line(cell)}</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	{/each}
{/snippet}

{#each parts as part, i}
	{#if i === 0}
		{@render content(part, true)}
	{:else}
		<section>{@render content(part)}</section>
	{/if}
{/each}

<style>
	/* A table with many columns scrolls on its own. The page never does. */
	.table {
		margin: 1.25rem 0 1.5rem;
		overflow-x: auto;
	}
	table {
		margin: 0;
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		margin: 1.5rem 0;
		border-radius: var(--control-radius);
		background: var(--bg2);
	}
</style>
