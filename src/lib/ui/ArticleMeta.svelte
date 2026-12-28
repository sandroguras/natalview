<script lang="ts">
	import { siTelegram, siWhatsapp, siX } from 'simple-icons';
	import { onDestroy } from 'svelte';
	import type { Guide } from '$lib/content/guides';
	import type { Messages } from '$lib/i18n';
	import { LOCALE_INFO, type Locale } from '$lib/i18n/locales';
	import { networkUrl } from '$lib/share/social';
	import { SITE_URL } from '$lib/site';
	import { copyText } from './clipboard';

	let { guide, locale, messages: m }: { guide: Guide; locale: Locale; messages: Messages } = $props();
	const url = $derived(SITE_URL + guide.path);
	const date = $derived(
		new Intl.DateTimeFormat(LOCALE_INFO[locale].intl, { dateStyle: 'long', timeZone: 'UTC' }).format(
			new Date(guide.published)
		)
	);
	const networks = [
		['x', siX],
		['whatsapp', siWhatsapp],
		['telegram', siTelegram]
	] as const;
	let state = $state<'idle' | 'copied' | 'manual'>('idle');
	let timer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(timer));
	async function copy() {
		clearTimeout(timer);
		const ok = await copyText(url).catch(() => false);
		state = ok ? 'copied' : 'manual';
		if (ok)
			timer = setTimeout(() => {
				state = 'idle';
			}, 2500);
	}
</script>

<div class="meta">
	<time datetime={guide.published}>{date}</time>
	<div role="group" aria-label={m.buttons.share}>
		{#each networks as [id, icon] (id)}
			{@const label = m.share.on(icon.title)}
			<a href={networkUrl(id, url)} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon.path} /></svg>
			</a>
		{/each}
		<button type="button" onclick={copy} aria-label={m.buttons.copyLink} title={m.buttons.copyLink}>
			<svg
				viewBox="0 0 24 24"
				aria-hidden="true"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				{#if state === 'copied'}<path d="m4 12 5 5L20 6" />{:else}<path
						d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19"
					/>{/if}
			</svg>
		</button>
		<span role="status">{state === 'copied' ? m.buttons.copied : ''}</span>
	</div>
	{#if state === 'manual'}<input
			readonly
			value={url}
			aria-label={m.buttons.copyLink}
			onfocus={(event) => event.currentTarget.select()}
		/>{/if}
</div>

<style>
	.meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0.25rem 1rem;
		color: var(--dim);
		font-size: 0.875rem;
		margin-bottom: 1.25rem;
		padding-bottom: 0.5rem;
		border-bottom: 1px solid var(--line);
	}
	[role='group'] {
		display: flex;
		position: relative;
	}
	a,
	button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: var(--control-radius);
		background: transparent;
		cursor: pointer;
		color: inherit;
		padding: 0;
	}
	a:hover,
	button:hover {
		color: var(--metal);
		background: color-mix(in srgb, var(--metal) 10%, transparent);
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	svg {
		width: 18px;
		height: 18px;
	}
	a svg {
		fill: currentColor;
	}
	span:not(:empty) {
		position: absolute;
		right: 0;
		top: 100%;
		background: var(--bg);
		color: var(--metal);
		padding: 0.375rem 0.625rem;
		border: 1px solid var(--line);
		border-radius: var(--chip-radius);
		white-space: nowrap;
	}
	input {
		width: 100%;
		min-width: 0;
		min-height: 44px;
	}
</style>
