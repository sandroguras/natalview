<script lang="ts">
	import { NETS, MORE_ICON } from '$lib/share/networkIcons';
	import { SHARE_TARGETS, DESKTOP_PAGES, shareEnv, shareMode } from '$lib/share/sharePlan';
	import { onDestroy, onMount } from 'svelte';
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
	let nativeShare = $state(false);
	let card = $state<File>();
	onMount(() => {
		nativeShare = typeof navigator.share === 'function';
		if (!nativeShare || shareMode(shareEnv()) !== 'sheet') return;
		const controller = new AbortController();
		// Prepare the card before a tap. Instagram accepts pictures instead of article links.
		fetch(guide.image, { signal: controller.signal })
			.then(async (response) => {
				if (!response.ok) return;
				const file = new File([await response.blob()], 'NatalView.jpg', { type: 'image/jpeg' });
				if (navigator.canShare?.({ files: [file] })) card = file;
			})
			.catch(() => {
				/* The image download remains available. */
			});
		return () => controller.abort();
	});
	async function share(files?: File[]) {
		try {
			await navigator.share(files ? { files } : { title: guide.heading, url });
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') return;
			if (files) downloadCard();
			else await copy();
		}
	}
	function downloadCard() {
		const a = document.createElement('a');
		a.href = guide.image;
		a.download = 'NatalView.jpg';
		a.click();
	}
	let copyState = $state<'idle' | 'copied' | 'manual'>('idle');
	let timer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(timer));
	async function copy() {
		clearTimeout(timer);
		const ok = await copyText(url).catch(() => false);
		copyState = ok ? 'copied' : 'manual';
		if (ok)
			timer = setTimeout(() => {
				copyState = 'idle';
			}, 2500);
	}
</script>

<div class="meta">
	<div class="date">
		<time datetime={guide.published}>{date}</time>
		{#if nativeShare}
			<button type="button" onclick={() => share()} aria-label={m.share.moreApps} title={m.share.moreApps}>
				<svg
					viewBox="0 0 24 24"
					aria-hidden="true"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<path d={MORE_ICON} />
				</svg>
			</button>
		{/if}
	</div>
	<div role="group" aria-label={m.buttons.share}>
		{#each SHARE_TARGETS as id (id)}
			{#if id !== 'other'}
				{@const label = m.share.on(NETS[id].name)}
				{#if id === 'instagram'}
					{#if card}
						<button type="button" aria-label={label} title={label} onclick={() => card && share([card])}>
							<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
								<path d={NETS[id].icon} />
							</svg>
						</button>
					{:else}
						{@const hint = label + ' · ' + m.share.downloadImage}
						<a
							href={DESKTOP_PAGES.instagram}
							onclick={downloadCard}
							target="_blank"
							rel="noopener noreferrer"
							aria-label={hint}
							title={hint}
						>
							<svg viewBox="0 0 24 24" aria-hidden="true"><path d={NETS[id].icon} /></svg>
						</a>
					{/if}
				{:else}
					<a
						href={networkUrl(id, url)}
						target="_blank"
						rel="noopener noreferrer"
						aria-label={label}
						title={label}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true"><path d={NETS[id].icon} /></svg>
					</a>
				{/if}
			{/if}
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
				{#if copyState === 'copied'}<path d="m4 12 5 5L20 6" />{:else}<path
						d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19"
					/>{/if}
			</svg>
		</button>
		<span role="status">{copyState === 'copied' ? m.buttons.copied : ''}</span>
	</div>
	{#if copyState === 'manual'}<input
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
	.date {
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}
	[role='group'] {
		display: grid;
		grid-template-columns: repeat(8, 44px);
		position: relative;
	}
	@media (max-width: 27em) {
		.date {
			width: 100%;
			justify-content: space-between;
		}
		[role='group'] {
			width: 100%;
			grid-template-columns: repeat(4, 1fr);
			justify-items: center;
		}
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
