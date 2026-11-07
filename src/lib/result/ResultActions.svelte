<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Chart } from '$lib/astro/types';
	import { track } from '$lib/analytics';
	import { buildAiText, txtFilename, TOPICS, type ExportMeta, type Topic } from '$lib/export/aiText';
	import type { ShareState } from '$lib/share/link';
	import { chartUrl, shareFragment } from '$lib/share/short';
	import type { Pictures } from '$lib/share/prepared';
	import ShareDrawer from '$lib/share/ShareDrawer.svelte';
	import AiBlock from './AiBlock.svelte';
	import { tick } from 'svelte';
	import { slide } from 'svelte/transition';
	import { cubicInOut } from 'svelte/easing';
	import { downloadBlob, downloadText } from '$lib/ui/download';
	/**
	 * What a visitor can do with a chart: the reading focus, Ask ChatGPT and the other AIs, Download and Share.
	 * Shown twice on the page: in the result panel and again under the chart data, so nobody has to scroll back
	 * up. The reading focus is shared between the two (bound from the page).
	 */
	let {
		chart, meta, share, topic = $bindable(), place, onexpand, onsettle
	}: {
		chart: Chart; meta: ExportMeta; share: ShareState; topic: Topic;
		/** Which copy this is: ids stay unique on the page, and analytics tell the two apart. */
		place: 'top' | 'bottom';
		/** true just before a drawer opens, false once the last one has finished closing. */
		onexpand?: (open: boolean) => void;
		/** Ends the wheel's build animation, so a picture taken from it shows the finished chart. */
		onsettle?: () => void;
	} = $props();

	const msg = $derived(i18n.m);

	// The chart and prompt for an AI; ChatGPT and Perplexity get it in their link and answer at once.
	const aiText = $derived(buildAiText(chart, meta, topic, msg));
	let openMenu = $state<'download' | 'share' | null>(null);
	let imageBusy = $state(false);
	let imageError = $state('');
	const toggle = (m: 'download' | 'share') => {
		if (openMenu === null) onexpand?.(true);
		// Both menus make a picture of the wheel: it must not be caught halfway through drawing.
		if (openMenu !== m) onsettle?.();
		openMenu = openMenu === m ? null : m;
	};
	const closed = () => openMenu === null && onexpand?.(false);
	// Out and back at an even pace: an ease-out (fast start, long soft stop) read as a little spring.
	const drop = { duration: 240, easing: cubicInOut };

	/** Both pictures, as files ready to hand to the share sheet or the download. New when the chart or language changes. */
	const buildPictures = $derived.by(() => {
		const [c, mt, m, locale] = [chart, meta, msg, i18n.locale];
		return async (): Promise<Pictures> => {
			// Opening the menu has just ended the wheel's animation; let the page draw that last frame before reading it.
			await tick();
			const wheel = document.querySelector('.stage svg')?.outerHTML;
			if (!wheel) throw new Error('share: the wheel is not on the page');
			// Loaded when the menu opens, never on page load.
			const { buildChartSvg, buildInstagramSvg, imageFilename, LIGHT_COLORS, svgToPng } = await import('$lib/export/chartImage');
			const tall = buildChartSvg(c, mt, wheel, LIGHT_COLORS, m, locale);
			const insta = buildInstagramSvg(c, mt, wheel, LIGHT_COLORS, m, locale);
			const [tallPng, instaPng] = await Promise.all([
				svgToPng(tall.svg, tall.width, tall.height),
				svgToPng(insta.svg, insta.width, insta.height)
			]);
			return {
				tall: new File([tallPng], imageFilename(mt), { type: 'image/png' }),
				instagram: new File([instaPng], imageFilename(mt, { variant: 'instagram' }), { type: 'image/png' })
			};
		};
	});

	async function downloadImage() {
		openMenu = null;
		imageError = '';
		imageBusy = true;
		try {
			// The finished wheel, not a frame of its animation (opening this menu ended it).
			await tick();
			const wheel = document.querySelector('.stage svg');
			if (!wheel) return;
			// Loaded on demand so the image code never weighs on the first page load.
			const { buildChartSvg, LIGHT_COLORS, svgToPng, imageFilename } = await import('$lib/export/chartImage');
			const { svg, width, height } = buildChartSvg(chart, meta, wheel.outerHTML, LIGHT_COLORS, msg, i18n.locale);
			downloadBlob(imageFilename(meta), await svgToPng(svg, width, height));
			track('download_png', { place });
		} catch {
			imageError = msg.result.imageError;
		} finally {
			imageBusy = false;
		}
	}

	function download() {
		openMenu = null;
		downloadText(txtFilename(meta), buildAiText(chart, meta, topic, msg));
		track('download_txt', { place });
	}
	const buildShareUrl = () => chartUrl(location.origin, shareFragment(share));
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (openMenu = null)} />

<AiBlock
	text={aiText} topics={TOPICS} bind:topic topicName={(t) => msg.topics[t]}
	label={msg.buttons.askAi} sub={msg.buttons.askAiSub} {place}
/>
<div class="row2">
	<button class="ghost menu-btn" class:on={openMenu === 'download'} aria-expanded={openMenu === 'download'} aria-controls="drawer-download-{place}" onclick={() => toggle('download')} disabled={imageBusy}>
		{imageBusy ? msg.buttons.preparingImage : msg.buttons.download}<span class="caret" aria-hidden="true"></span>
	</button>
	<button class="ghost menu-btn" class:on={openMenu === 'share'} aria-expanded={openMenu === 'share'} aria-controls="drawer-share-{place}" onclick={() => toggle('share')}>
		{msg.buttons.share}<span class="caret" aria-hidden="true"></span>
	</button>
</div>
<!-- The options open inside the card and push the rest down, rather than floating over it. -->
{#if openMenu === 'download'}
	<div class="drawer" id="drawer-download-{place}" transition:slide={drop} onoutroend={closed}>
		<div class="choices">
			<button onclick={downloadImage}><b>{msg.download.image}</b><span>{msg.download.imageSub}</span></button>
			<button onclick={download}><b>{msg.download.text}</b><span>{msg.download.textSub}</span></button>
		</div>
	</div>
{/if}
{#if openMenu === 'share'}
	<ShareDrawer
		id="drawer-share-{place}" {place} {buildPictures} link={buildShareUrl}
		nativeTitle={msg.share.nativeTitle} privacy={msg.share.privacy} onclosed={closed}
	/>
{/if}
{#if imageError}<p class="warn">{imageError}</p>{/if}

<style>
	.warn { color: var(--hard); font-size: 0.8125rem; margin: 0 0 0.625rem; }
	.row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
	.menu-btn { display: flex; align-items: center; justify-content: center; gap: 0.5rem; }
	.caret { width: 0.4375rem; height: 0.4375rem; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: translateY(-0.125rem) rotate(45deg); transition: transform 0.24s ease-in-out; }
	.menu-btn.on { border-color: var(--metal); }
	.menu-btn.on .caret { transform: translateY(0.125rem) rotate(225deg); }
	.drawer { margin-top: 0.5rem; padding: 0.3125rem; border: 1px solid var(--line); border-radius: 0.25rem; background: color-mix(in srgb, var(--bg) 45%, transparent); }
	.choices { display: grid; grid-template-columns: 1fr 1fr; gap: 0.25rem; }
	.drawer button { display: grid; text-align: left; gap: 0.125rem; padding: 0.625rem 0.75rem; background: none; border: 0; border-radius: 0.1875rem; color: var(--ink); font: 400 0.875rem var(--sans); }
	.drawer button:hover, .drawer button:focus-visible { background: color-mix(in srgb, var(--metal) 14%, transparent); transform: none; }
	.drawer b { font-weight: 600; }
	.drawer span { font-size: 0.75rem; color: var(--dim); }
	.ghost { padding: 0.75rem 0.625rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.ghost:hover { border-color: var(--metal); }
	/* Touch: 44px targets. */
	@media (pointer: coarse) {
		.choices button { min-height: 2.75rem; }
		.ghost { min-height: 2.75rem; }
		.row2 .ghost { min-height: 3rem; }
	}
</style>
