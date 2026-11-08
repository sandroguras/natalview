<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Chart } from '$lib/astro/types';
	import type { CrossAspect } from '$lib/astro/synastry';
	import { track } from '$lib/analytics';
	import type { ExportMeta } from '$lib/export/aiText';
	import { buildPairAiText, pairLinkText, pairTxtFilename } from '$lib/export/pairText';
	import { PAIR_TOPICS, type PairLabels, type PairTopic } from '$lib/content/pair';
	import type { ShareState } from '$lib/share/link';
	import { chartUrl, pairFragment } from '$lib/share/short';
	import type { Pictures } from '$lib/share/prepared';
	import ShareDrawer from '$lib/share/ShareDrawer.svelte';
	import Wheel from '$lib/wheel/Wheel.svelte';
	import AiBlock from './AiBlock.svelte';
	import { tick } from 'svelte';
	import { slide } from 'svelte/transition';
	import { cubicInOut } from 'svelte/easing';
	import { downloadBlob, downloadText } from '$lib/ui/download';

	/**
	 * What a visitor can do with a pair: the topic, Ask ChatGPT about the pair and the other AIs, Download and
	 * Share. Shown twice, like ResultActions: in the pair panel and under the chart data (the topic is shared).
	 */
	let {
		chartA, chartB, metaA, metaB, shareA, shareB, cross, labels, topic = $bindable(), place, onexpand
	}: {
		chartA: Chart; chartB: Chart; metaA: ExportMeta; metaB: ExportMeta; shareA: ShareState; shareB: ShareState;
		cross: CrossAspect[]; labels: PairLabels; topic: PairTopic;
		place: 'top' | 'bottom';
		/** true just before a drawer opens, false once the last one has finished closing. */
		onexpand?: (open: boolean) => void;
	} = $props();

	const msg = $derived(i18n.m);

	// The full text is copied and goes to Gemini; ChatGPT and Perplexity get it in their link, cut to fit.
	const aiText = $derived(buildPairAiText(chartA, metaA, chartB, metaB, cross, topic, msg));
	const aiLinkText = $derived(pairLinkText(chartA, metaA, chartB, metaB, cross, topic, msg));

	let openMenu = $state<'download' | 'share' | null>(null);
	let imageBusy = $state(false);
	let imageError = $state('');
	const toggle = (m: 'download' | 'share') => {
		if (openMenu === null) onexpand?.(true);
		openMenu = openMenu === m ? null : m;
	};
	const closed = () => openMenu === null && onexpand?.(false);
	const drop = { duration: 240, easing: cubicInOut };

	/**
	 * The two finished wheels for the picture. The page shows only one of them, so both are drawn here, off
	 * screen, while a menu is open; nothing else reads them.
	 */
	let wheelsEl = $state<HTMLElement | null>(null);
	async function wheels(): Promise<[string, string]> {
		await tick();
		const svgs = wheelsEl?.querySelectorAll(':scope > div > svg');
		if (!svgs || svgs.length !== 2) throw new Error('pair: the wheels are not drawn');
		return [svgs[0].outerHTML, svgs[1].outerHTML];
	}

	/**
	 * Both pair pictures, and the tall one cut into pages for Telegram and WhatsApp, as files for the share sheet
	 * or the download. New when the pair or the language changes.
	 */
	const buildPictures = $derived.by(() => {
		const [a, b, ma, mb, cr, lb, m, locale] = [chartA, chartB, metaA, metaB, cross, labels, msg, i18n.locale];
		return async (): Promise<Pictures> => {
			const [wa, wb] = await wheels();
			// Loaded when the menu opens, never on page load.
			const [{ LIGHT_COLORS, svgToPng }, { buildPairSvg, buildPairInstagramSvg, buildPairPages, pairImageFilename, pairPageFilename }] = await Promise.all([
				import('$lib/export/chartImage'),
				import('$lib/export/pairImage')
			]);
			const tall = buildPairSvg(a, b, { a: ma, b: mb }, wa, wb, cr, lb, LIGHT_COLORS, m, locale);
			const insta = buildPairInstagramSvg(a, b, wa, wb, cr, lb, LIGHT_COLORS, m, locale);
			const pages = buildPairPages(a, b, { a: ma, b: mb }, wa, wb, cr, lb, LIGHT_COLORS, m, locale);
			const [tallPng, instaPng, ...pagePngs] = await Promise.all([
				svgToPng(tall.svg, tall.width, tall.height),
				svgToPng(insta.svg, insta.width, insta.height),
				...pages.map((p) => svgToPng(p.svg, p.width, p.height))
			]);
			return {
				tall: new File([tallPng], pairImageFilename(), { type: 'image/png' }),
				instagram: new File([instaPng], pairImageFilename('instagram'), { type: 'image/png' }),
				pages: pagePngs.map((png, i) => new File([png], pairPageFilename(i + 1), { type: 'image/png' }))
			};
		};
	});

	async function downloadImage() {
		imageError = '';
		imageBusy = true;
		try {
			// Read the wheels before the menu closes: they are drawn only while it is open.
			const [wa, wb] = await wheels();
			openMenu = null;
			const [{ LIGHT_COLORS, svgToPng }, { buildPairSvg, pairImageFilename }] = await Promise.all([
				import('$lib/export/chartImage'),
				import('$lib/export/pairImage')
			]);
			const { svg, width, height } = buildPairSvg(chartA, chartB, { a: metaA, b: metaB }, wa, wb, cross, labels, LIGHT_COLORS, msg, i18n.locale);
			downloadBlob(pairImageFilename(), await svgToPng(svg, width, height));
			track('download_png', { place, mode: 'pair' });
		} catch {
			openMenu = null;
			imageError = msg.result.imageError;
		} finally {
			imageBusy = false;
		}
	}

	function download() {
		openMenu = null;
		downloadText(pairTxtFilename(metaA, metaB), aiText);
		track('download_txt', { place, mode: 'pair' });
	}
	const buildShareUrl = () => chartUrl(location.origin, pairFragment(shareA, shareB));
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (openMenu = null)} />

<AiBlock
	text={aiText} linkText={aiLinkText} topics={PAIR_TOPICS} bind:topic topicName={(t) => msg.pairTopics[t]}
	label={msg.pair.askAi} sub={msg.pair.askAiSub} {place} mode="pair"
/>
<div class="row2">
	<button class="ghost menu-btn" class:on={openMenu === 'download'} aria-expanded={openMenu === 'download'} aria-controls="pair-download-{place}" onclick={() => toggle('download')} disabled={imageBusy}>
		{imageBusy ? msg.buttons.preparingImage : msg.buttons.download}<span class="caret" aria-hidden="true"></span>
	</button>
	<button class="ghost menu-btn" class:on={openMenu === 'share'} aria-expanded={openMenu === 'share'} aria-controls="pair-share-{place}" onclick={() => toggle('share')}>
		{msg.buttons.share}<span class="caret" aria-hidden="true"></span>
	</button>
</div>
{#if openMenu === 'download'}
	<div class="drawer" id="pair-download-{place}" transition:slide={drop} onoutroend={closed}>
		<div class="choices">
			<button onclick={downloadImage}><b>{msg.download.image}</b><span>PNG · {labels.pair}</span></button>
			<button onclick={download}><b>{msg.download.text}</b><span>.txt · {labels.pair}</span></button>
		</div>
	</div>
{/if}
{#if openMenu === 'share'}
	<ShareDrawer
		id="pair-share-{place}" {place} {buildPictures} link={buildShareUrl}
		nativeTitle={msg.pair.nativeTitle} privacy={msg.pair.privacy} warn event="share_pair" onclosed={closed}
	/>
{/if}
{#if imageError}<p class="warn">{imageError}</p>{/if}
{#if openMenu}
	<!-- Both finished wheels for the picture: off screen, out of the layout and of the accessibility tree. -->
	<div class="offstage" bind:this={wheelsEl} aria-hidden="true" inert>
		<div><Wheel chart={chartA} t={Infinity} /></div>
		<div><Wheel chart={chartB} t={Infinity} /></div>
	</div>
{/if}

<style>
	.warn { color: var(--hard); font-size: 0.8125rem; margin: 0.5rem 0 0.625rem; }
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
	/* Fixed and moved off to the left: it adds nothing to the page's height or its scroll width. */
	.offstage { position: fixed; top: 0; left: 0; width: 37.5rem; transform: translateX(-200vw); visibility: hidden; pointer-events: none; }
	@media (pointer: coarse) {
		.choices button { min-height: 2.75rem; }
		.ghost { min-height: 2.75rem; }
		.row2 .ghost { min-height: 3rem; }
	}
</style>
