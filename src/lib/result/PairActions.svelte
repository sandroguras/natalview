<script lang="ts">
	import ChineseStyle from '$lib/result/ChineseStyle.svelte';
	import { readingAccess } from '$lib/reading/access.svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Chart } from '$lib/astro/types';
	import type { CrossAspect } from '$lib/astro/synastry';
	import { track } from '$lib/analytics';
	import type { ExportMeta } from '$lib/export/aiText';
	import { buildPairAiText, PAIR_TEXT_FILENAME } from '$lib/export/pairText';
	import { PAIR_TOPICS, pairLabels, type PairLabels, type PairTopic } from '$lib/content/pair';
	import type { ShareState } from '$lib/share/link';
	import { chartUrl, pairFragment } from '$lib/share/short';
	import type { Pictures } from '$lib/share/prepared';
	import { incognito } from '$lib/share/incognito.svelte';
	import Wheel from '$lib/wheel/Wheel.svelte';
	import ActionMenus from './ActionMenus.svelte';
	import ReadingButton from './ReadingButton.svelte';
	import { tick } from 'svelte';
	import { downloadBlob, downloadText } from '$lib/ui/download';

	/**
	 * What a visitor can do with a pair: the topic and the on-site compatibility reading, Download and
	 * Share. Shown twice, like ResultActions: in the pair panel and under the chart data (the topic is shared).
	 */
	let {
		chartA,
		chartB,
		metaA,
		metaB,
		shareA,
		shareB,
		cross,
		labels,
		topic = $bindable(),
		place,
		onexpand
	}: {
		chartA: Chart;
		chartB: Chart;
		metaA: ExportMeta;
		metaB: ExportMeta;
		shareA: ShareState;
		shareB: ShareState;
		cross: CrossAspect[];
		labels: PairLabels;
		topic: PairTopic;
		place: 'top' | 'bottom';
		/** true just before a drawer opens, false once the last one has finished closing. */
		onexpand?: (open: boolean) => void;
	} = $props();

	const msg = $derived(i18n.m);

	let openMenu = $state<'download' | 'share' | null>(null);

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
		// New pictures when incognito changes too: they hide both people's birth data then.
		const [a, b, ma, mb, cr, m, locale, hidden] = [
			chartA,
			chartB,
			metaA,
			metaB,
			cross,
			msg,
			i18n.locale,
			incognito.on
		];
		// Saved names ("Taurus (Tanya)") go in the pictures too, but not in incognito ones: the signs alone there.
		const lb = hidden ? pairLabels(a, b, m) : labels;
		return async (): Promise<Pictures> => {
			const [wa, wb] = await wheels();
			// Loaded when the menu opens, never on page load.
			const [
				{ LIGHT_COLORS, svgToPng },
				{ buildPairSvg, buildPairInstagramSvg, buildPairPages, pairImageFilename, pairPageFilename }
			] = await Promise.all([import('$lib/export/chartImage'), import('$lib/export/pairImage')]);
			const tall = buildPairSvg(a, b, { a: ma, b: mb }, wa, wb, cr, lb, LIGHT_COLORS, m, locale, { hidden });
			const insta = buildPairInstagramSvg(a, b, wa, wb, cr, lb, LIGHT_COLORS, m, locale);
			const pages = buildPairPages(a, b, { a: ma, b: mb }, wa, wb, cr, lb, LIGHT_COLORS, m, locale, { hidden });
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

	async function downloadImage(close: () => void) {
		try {
			// Read the wheels before the menu closes: they are drawn only while it is open.
			const [wa, wb] = await wheels();
			close();
			const [{ LIGHT_COLORS, svgToPng }, { buildPairSvg, pairImageFilename }] = await Promise.all([
				import('$lib/export/chartImage'),
				import('$lib/export/pairImage')
			]);
			const hidden = incognito.on;
			const lb = hidden ? pairLabels(chartA, chartB, msg) : labels;
			const { svg, width, height } = buildPairSvg(
				chartA,
				chartB,
				{ a: metaA, b: metaB },
				wa,
				wb,
				cross,
				lb,
				LIGHT_COLORS,
				msg,
				i18n.locale,
				{ hidden }
			);
			downloadBlob(pairImageFilename(), await svgToPng(svg, width, height));
			track('download_png', { place, mode: 'pair', incognito: hidden ? 'yes' : 'no' });
		} catch (e) {
			close();
			throw e;
		}
	}

	function download() {
		downloadText(PAIR_TEXT_FILENAME, buildPairAiText(chartA, metaA, chartB, metaB, cross, topic, msg));
		track('download_txt', { place, mode: 'pair' });
	}
	const buildShareUrl = () => chartUrl(location.origin, pairFragment(shareA, shareB));
</script>

{#if readingAccess.available}
	<ChineseStyle />
	<ReadingButton mode="pair" topics={PAIR_TOPICS} bind:topic topicName={(t) => msg.pairTopics[t]} {place} />
{/if}
<ActionMenus
	ids="pair"
	{place}
	bind:open={openMenu}
	imageSub="PNG · {labels.pair}"
	textSub=".txt · {labels.pair}"
	onimage={downloadImage}
	ontext={download}
	share={{
		buildPictures,
		link: buildShareUrl,
		nativeTitle: msg.pair.nativeTitle,
		privacy: msg.pair.privacy,
		warn: true,
		event: 'share_pair'
	}}
	spaced
	{onexpand}
/>
{#if openMenu}
	<!-- Both finished wheels for the picture: off screen, out of the layout and of the accessibility tree. -->
	<div class="offstage" bind:this={wheelsEl} aria-hidden="true" inert>
		<div><Wheel chart={chartA} t={Infinity} /></div>
		<div><Wheel chart={chartB} t={Infinity} /></div>
	</div>
{/if}

<style>
	/* Fixed and moved off to the left: it adds nothing to the page's height or its scroll width. */
	.offstage {
		position: fixed;
		top: 0;
		left: 0;
		width: 37.5rem;
		transform: translateX(-200vw);
		visibility: hidden;
		pointer-events: none;
	}
</style>
