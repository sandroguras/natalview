<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Chart } from '$lib/astro/types';
	import { track } from '$lib/analytics';
	import { buildAiText, txtFilename, TOPICS, type ExportMeta, type Topic } from '$lib/export/aiText';
	import type { ShareState } from '$lib/share/link';
	import { chartUrl, shareFragment } from '$lib/share/short';
	import type { Pictures } from '$lib/share/prepared';
	import { incognito } from '$lib/share/incognito.svelte';
	import ActionMenus from './ActionMenus.svelte';
	import AiBlock from './AiBlock.svelte';
	import { tick } from 'svelte';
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

	/** Both pictures, as files ready to hand to the share sheet or the download. New when the chart or language changes. */
	const buildPictures = $derived.by(() => {
		// New pictures when incognito changes too: they hide the birth data then.
		const [c, mt, m, locale, hidden] = [chart, meta, msg, i18n.locale, incognito.on];
		return async (): Promise<Pictures> => {
			// Opening the menu has just ended the wheel's animation; let the page draw that last frame before reading it.
			await tick();
			const wheel = document.querySelector('.stage svg')?.outerHTML;
			if (!wheel) throw new Error('share: the wheel is not on the page');
			// Loaded when the menu opens, never on page load.
			const { buildChartSvg, buildInstagramSvg, imageFilename, LIGHT_COLORS, svgToPng } = await import('$lib/export/chartImage');
			const tall = buildChartSvg(c, mt, wheel, LIGHT_COLORS, m, locale, { hidden });
			const insta = buildInstagramSvg(c, mt, wheel, LIGHT_COLORS, m, locale, { hidden });
			const [tallPng, instaPng] = await Promise.all([
				svgToPng(tall.svg, tall.width, tall.height),
				svgToPng(insta.svg, insta.width, insta.height)
			]);
			return {
				tall: new File([tallPng], imageFilename(mt, { hidden }), { type: 'image/png' }),
				instagram: new File([instaPng], imageFilename(mt, { variant: 'instagram', hidden }), { type: 'image/png' })
			};
		};
	});

	async function downloadImage(close: () => void) {
		close();
		// The finished wheel, not a frame of its animation (opening this menu ended it).
		await tick();
		const wheel = document.querySelector('.stage svg');
		if (!wheel) return;
		// Loaded on demand so the image code never weighs on the first page load.
		const { buildChartSvg, LIGHT_COLORS, svgToPng, imageFilename } = await import('$lib/export/chartImage');
		const hidden = incognito.on;
		const { svg, width, height } = buildChartSvg(chart, meta, wheel.outerHTML, LIGHT_COLORS, msg, i18n.locale, { hidden });
		downloadBlob(imageFilename(meta, { hidden }), await svgToPng(svg, width, height));
		track('download_png', { place, incognito: hidden ? 'yes' : 'no' });
	}

	function download() {
		downloadText(txtFilename(meta), buildAiText(chart, meta, topic, msg));
		track('download_txt', { place });
	}
	const buildShareUrl = () => chartUrl(location.origin, shareFragment(share));
</script>

<AiBlock
	text={aiText} topics={TOPICS} bind:topic topicName={(t) => msg.topics[t]}
	label={msg.buttons.askAi} sub={msg.buttons.askAiSub} {place}
/>
<ActionMenus
	ids="drawer" {place} imageSub={msg.download.imageSub} textSub={msg.download.textSub}
	onimage={downloadImage} ontext={download}
	share={{ buildPictures, link: buildShareUrl, nativeTitle: msg.share.nativeTitle, privacy: msg.share.privacy }}
	{onexpand} {onsettle}
/>
