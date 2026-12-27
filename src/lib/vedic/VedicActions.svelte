<script lang="ts">
	import ChineseStyle from '$lib/result/ChineseStyle.svelte';
	import { readingAccess } from '$lib/reading/access.svelte';
	import { flushSync, mount, tick, unmount } from 'svelte';
	import { track } from '$lib/analytics';
	import type { ExportMeta } from '$lib/export/aiText';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { READING_TOPICS, type ReadingTopic } from '$lib/reading/types';
	import ActionMenus from '$lib/result/ActionMenus.svelte';
	import ReadingButton from '$lib/result/ReadingButton.svelte';
	import { incognito } from '$lib/share/incognito.svelte';
	import type { ShareState } from '$lib/share/link';
	import type { Pictures } from '$lib/share/prepared';
	import { downloadBlob, downloadText } from '$lib/ui/download';
	import type { ChartStyle } from './chartStyle';
	import SquareChart from './SquareChart.svelte';
	import { jdNow } from './dashaView';
	import type { VedicChart } from './types';
	import { buildVedicAiText, VEDIC_TEXT_FILENAME } from './vedicText';
	import { vedicFragment, vedicUrl } from './vedicLink';

	/**
	 * The Vedic counterpart of ResultActions: the reading focus and the on-site reading, Download and Share. Shown
	 * twice on the page: in the panel and again under the table, so nobody has to scroll back up. The reading focus
	 * is shared between the two (bound from the page).
	 */
	let {
		chart,
		meta,
		share,
		style,
		topic = $bindable(),
		place,
		onsettle
	}: {
		chart: VedicChart;
		meta: ExportMeta;
		share: ShareState;
		/** The drawing on screen (North or South): the picture shows the same one. */
		style: ChartStyle;
		topic: ReadingTopic;
		/** Which copy this is: ids stay unique on the page, and analytics tell the two apart. */
		place: 'top' | 'bottom';
		/** Ends the square's build, so a picture taken from it shows the finished chart. */
		onsettle?: () => void;
	} = $props();

	const msg = $derived(i18n.m);

	/**
	 * The birth chart's square as it rests on the page: the drawing in the style on screen, never the navamsa. While
	 * the styles cross-fade both drawings are there; the one asked for is the one coming in.
	 */
	async function squareMarkup(shown: ChartStyle): Promise<string> {
		// Opening the menu has just ended the build; let the page draw that last frame before reading it.
		await tick();
		const square = document.querySelector(`svg[data-division="d1"][data-style="${shown}"]`)?.outerHTML;
		if (!square) throw new Error('share: the square chart is not on the page');
		return square;
	}

	/**
	 * The navamsa's square at rest, for the tall picture, or null without a birth time (there is no navamsa then).
	 * Drawn finished off screen rather than read from the page, where it may still be waiting to build until the
	 * visitor scrolls to it: saving a picture must not spend that build.
	 */
	function navamsaMarkup(c: VedicChart, shown: ChartStyle): string | null {
		if (!c.timeKnown) return null;
		const host = document.createElement('div');
		host.style.cssText = 'position:fixed;left:-10000px;top:0;width:300px;visibility:hidden';
		document.body.append(host);
		let drawn: ReturnType<typeof mount> | null = null;
		try {
			drawn = mount(SquareChart, {
				target: host,
				props: { chart: c, style: shown, division: 'd9', t: Infinity }
			});
			flushSync();
			return host.querySelector('svg[data-division="d9"]')?.outerHTML ?? null;
		} finally {
			if (drawn) void unmount(drawn);
			host.remove();
		}
	}

	/** Both pictures, as files ready to hand to the share sheet or the download. New when the chart, style or language changes. */
	const buildPictures = $derived.by(() => {
		// New pictures when incognito changes too: they hide the birth data then.
		const [c, mt, m, locale, hidden, shown] = [chart, meta, msg, i18n.locale, incognito.on, style];
		return async (): Promise<Pictures> => {
			const square = await squareMarkup(shown);
			// Loaded when the menu opens, never on page load.
			const [{ svgToPng }, { buildVedicSvg, buildVedicInstagramSvg, vedicImageFilename, VEDIC_COLORS }] =
				await Promise.all([import('$lib/export/chartImage'), import('./vedicImage')]);
			const tall = buildVedicSvg(c, mt, square, VEDIC_COLORS, m, locale, {
				hidden,
				navamsa: navamsaMarkup(c, shown)
			});
			const insta = buildVedicInstagramSvg(c, mt, square, VEDIC_COLORS, m, locale, { hidden });
			const [tallPng, instaPng] = await Promise.all([
				svgToPng(tall.svg, tall.width, tall.height),
				svgToPng(insta.svg, insta.width, insta.height)
			]);
			return {
				tall: new File([tallPng], vedicImageFilename(mt, { hidden }), { type: 'image/png' }),
				instagram: new File([instaPng], vedicImageFilename(mt, { variant: 'instagram', hidden }), {
					type: 'image/png'
				})
			};
		};
	});

	async function downloadImage(close: () => void) {
		close();
		// The finished square, not a frame of its build (opening this menu ended it).
		const square = await squareMarkup(style);
		// Loaded on demand so the picture code never weighs on the first page load.
		const [{ svgToPng }, { buildVedicSvg, vedicImageFilename, VEDIC_COLORS }] = await Promise.all([
			import('$lib/export/chartImage'),
			import('./vedicImage')
		]);
		const hidden = incognito.on;
		const { svg, width, height } = buildVedicSvg(chart, meta, square, VEDIC_COLORS, msg, i18n.locale, {
			hidden,
			navamsa: navamsaMarkup(chart, style)
		});
		downloadBlob(vedicImageFilename(meta, { hidden }), await svgToPng(svg, width, height));
		track('download_png', { place, incognito: hidden ? 'yes' : 'no', mode: 'vedic' });
	}

	function download() {
		downloadText(VEDIC_TEXT_FILENAME, buildVedicAiText(chart, meta, topic, msg, jdNow()));
		track('download_txt', { place, mode: 'vedic' });
	}
	const buildShareUrl = () => vedicUrl(location.origin, vedicFragment(share));
</script>

<!-- The reading works with or without a birth time: without one it rests on what holds all day. -->
{#if readingAccess.available}
	<ChineseStyle />
	<ReadingButton mode="single" topics={READING_TOPICS} bind:topic topicName={(t) => msg.topics[t]} {place} />
{/if}
<ActionMenus
	ids="vedic"
	{place}
	imageSub={msg.vedic.download.imageSub}
	textSub={msg.vedic.download.textSub}
	onimage={downloadImage}
	ontext={download}
	share={{
		buildPictures,
		link: buildShareUrl,
		nativeTitle: msg.vedic.share.nativeTitle,
		privacy: msg.share.privacy,
		mode: 'vedic'
	}}
	{onsettle}
/>
