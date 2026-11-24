<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Chart } from '$lib/astro/types';
	import { track } from '$lib/analytics';
	import { buildAiText, txtFilename, type ExportMeta } from '$lib/export/aiText';
	import { READING_TOPICS, type ReadingTopic } from '$lib/reading/types';
	import type { ShareState } from '$lib/share/link';
	import { chartUrl, shareFragment } from '$lib/share/short';
	import type { Pictures } from '$lib/share/prepared';
	import { incognito } from '$lib/share/incognito.svelte';
	import ActionMenus from './ActionMenus.svelte';
	import ReadingButton from './ReadingButton.svelte';
	import { tick } from 'svelte';
	import { downloadBlob, downloadText } from '$lib/ui/download';
	import { plainWheelSvg } from '$lib/wheel/plain';
	import { useSky } from '$lib/transits/context';
	import { dayMonthYear, jdToDate } from '$lib/transits/text';
	import { SKY_TOPICS, type SkyTopic } from '$lib/reading/types';
	import type { Snippet } from 'svelte';
	/**
	 * What a visitor can do with a chart: the reading focus and the on-site reading, Download and Share.
	 * Shown twice on the page: in the result panel and again under the chart data, so nobody has to scroll back
	 * up. The reading focus is shared between the two (bound from the page).
	 */
	let {
		chart, meta, share, topic = $bindable(), place, onexpand, onsettle, more
	}: {
		chart: Chart; meta: ExportMeta; share: ShareState; topic: ReadingTopic;
		/** The other texts written for the visitor (a question, the deep reading), in one zone with the reading. */
		more?: Snippet;
		/** Which copy this is: ids stay unique on the page, and analytics tell the two apart. */
		place: 'top' | 'bottom';
		/** true just before a drawer opens, false once the last one has finished closing. */
		onexpand?: (open: boolean) => void;
		/** Ends the wheel's build animation, so a picture taken from it shows the finished chart. */
		onsettle?: () => void;
	} = $props();

	const msg = $derived(i18n.m);
	const skyOf = useSky();
	/** With the day's sky on, the reading button writes the sky reading of the chosen day. */
	const sky = $derived(skyOf()?.on ? skyOf() : null);
	const skyName = (t: SkyTopic) => (t === 'overall' ? msg.sky.overall : msg.topics[t]);
	const skySub = $derived(sky ? (sky.day === 0 ? msg.sky.readingToday : msg.sky.readingOn(dayMonthYear(i18n.locale, jdToDate(sky.jd)))) : '');


	/** Both pictures, as files ready to hand to the share sheet or the download. New when the chart or language changes. */
	const buildPictures = $derived.by(() => {
		// New pictures when incognito changes too: they hide the birth data then.
		const [c, mt, m, locale, hidden] = [chart, meta, msg, i18n.locale, incognito.on];
		return async (): Promise<Pictures> => {
			// Opening the menu has just ended the wheel's animation; let the page draw that last frame before reading it.
			await tick();
			const svg = document.querySelector('.stage svg')?.outerHTML;
			// The plain birth chart, even while the day's sky is shown around it.
			const wheel = svg && plainWheelSvg(svg);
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
		const { svg, width, height } = buildChartSvg(chart, meta, plainWheelSvg(wheel.outerHTML), LIGHT_COLORS, msg, i18n.locale, { hidden });
		downloadBlob(imageFilename(meta, { hidden }), await svgToPng(svg, width, height));
		track('download_png', { place, incognito: hidden ? 'yes' : 'no' });
	}

	function download() {
		downloadText(txtFilename(meta), buildAiText(chart, meta, topic, msg));
		track('download_txt', { place });
	}
	const buildShareUrl = () => chartUrl(location.origin, shareFragment(share));
</script>

{#if sky}
	<ReadingButton mode="single" topics={SKY_TOPICS} bind:topic={sky.topic} topicName={skyName} {place} sub={skySub} />
{:else}
	<ReadingButton mode="single" topics={READING_TOPICS} bind:topic topicName={(t) => msg.topics[t]} {place} />
{/if}
{#if more}<div class="more">{@render more()}</div>{/if}
<ActionMenus
	ids="drawer" {place} imageSub={msg.download.imageSub} textSub={msg.download.textSub}
	onimage={downloadImage} ontext={download}
	share={{ buildPictures, link: buildShareUrl, nativeTitle: msg.share.nativeTitle, privacy: msg.share.privacy }}
	{onexpand} {onsettle}
/>

<style>
	/* The reading's zone: its buttons 0.75rem apart, like every stacked button on the panel, and the panel's wider
	   gap before Download and Share. */
	.more { display: flex; flex-direction: column; gap: 0.75rem; margin-bottom: 1.25rem; }
</style>
