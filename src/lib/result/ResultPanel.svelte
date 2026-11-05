<script lang="ts">
	import { SIGN_GLYPHS, SIGN_NAMES, elementOf } from '$lib/astro/glyphs';
	import type { Chart } from '$lib/astro/types';
	import { track } from '$lib/analytics';
	import { chartSummary } from '$lib/content/placements';
	import { buildAiText, txtFilename, TOPIC_LABELS, type ExportMeta, type Topic } from '$lib/export/aiText';
	import type { ShareState } from '$lib/share/link';
	import { encodeShort, placeSlug } from '$lib/share/short';
	import { copyText } from '$lib/ui/clipboard';
	import { downloadBlob, downloadText } from '$lib/ui/download';
	import DeepReadingModal from './DeepReadingModal.svelte';

	let {
		chart, meta, share, mismatch, onedit
	}: { chart: Chart; meta: ExportMeta; share: ShareState; mismatch: boolean; onedit: () => void } = $props();

	let topic = $state<Topic>('personality');
	let copied = $state('');
	let confirmShare = $state(false);
	let deepOpen = $state(false);

	const big3 = $derived(
		(chart.input.timeKnown ? (['sun', 'moon', 'asc'] as const) : (['sun', 'moon'] as const)).map((id) => {
			const p = chart.points.find((x) => x.id === id)!;
			return { label: id === 'asc' ? 'Rising' : id === 'sun' ? 'Sun' : 'Moon', sign: p.sign };
		})
	);
	const flash = (what: string) => {
		copied = what;
		setTimeout(() => (copied = ''), 2200);
	};

	async function copyAi() {
		if (await copyText(buildAiText(chart, meta, topic))) flash('ai');
		track('copy_ai', { topic });
	}
	let menuOpen = $state(false);
	let menuWrap = $state<HTMLElement | null>(null);
	let imageBusy = $state(false);
	let imageError = $state('');

	async function downloadImage() {
		menuOpen = false;
		imageError = '';
		const wheel = document.querySelector('.stage svg');
		if (!wheel) return;
		imageBusy = true;
		try {
			// Loaded on demand so the image code never weighs on the first page load.
			const { buildChartSvg, readThemeColors, svgToJpeg, imageFilename } = await import('$lib/export/chartImage');
			const { svg, width, height } = buildChartSvg(chart, meta, wheel.outerHTML, readThemeColors());
			downloadBlob(imageFilename(meta), await svgToJpeg(svg, width, height));
			track('download_png');
		} catch {
			imageError = "Couldn't create the image. Try the text file instead.";
		} finally {
			imageBusy = false;
		}
	}

	function download() {
		menuOpen = false;
		downloadText(txtFilename(meta), buildAiText(chart, meta, topic));
		track('download_txt');
	}
	async function shareLink() {
		confirmShare = false;
		const fragment = encodeShort({
			date: share.date,
			time: share.time,
			settings: share.settings,
			offsetMinutes: share.offsetSet ? share.offsetMinutes : undefined,
			place:
				share.placeId !== null
					? { kind: 'id', id: share.placeId, slug: placeSlug(share.placeLabel) }
					: { kind: 'coords', lat: share.lat, lon: share.lon, tz: share.tz }
		});
		const url = `${location.origin}${location.pathname}#${fragment}`;
		if (await copyText(url)) flash('link');
		track('share_link');
	}
</script>

<svelte:window
	onclick={(e) => menuOpen && menuWrap && !menuWrap.contains(e.target as Node) && (menuOpen = false)}
	onkeydown={(e) => e.key === 'Escape' && (menuOpen = false)}
/>

<div class="result">
	<ul class="big3">
		{#each big3 as b}
			<li><small>{b.label}</small><span><span class="sym {elementOf(b.sign)}">{SIGN_GLYPHS[b.sign]}</span> {SIGN_NAMES[b.sign]}</span></li>
		{/each}
	</ul>
	<p class="blurb">{chartSummary(chart)}</p>

	{#if mismatch}<p class="warn">Something looks off with this calculation</p>{/if}
	{#if chart.houseSystemUsed && chart.houseSystemUsed !== chart.input.settings.houseSystem}
		<p class="note">Placidus isn't defined this far from the equator, so Porphyry houses are shown.</p>
	{/if}
	{#if chart.moonUncertain}
		<p class="note">Birth time unknown: the Moon may be off by up to 7°, and houses and the Ascendant are hidden.</p>
	{/if}

	<label class="topic">Reading focus
		<select bind:value={topic}>
			{#each Object.entries(TOPIC_LABELS) as [v, l]}<option value={v}>{l}</option>{/each}
		</select>
	</label>
	<button class="primary" onclick={copyAi}>
		{copied === 'ai' ? 'Copied. Paste it into your AI chat' : 'Copy for ChatGPT'}<span>chart + ready-made prompt</span>
	</button>
	<div class="row2">
		<div class="menu-wrap" bind:this={menuWrap}>
			<button class="ghost menu-btn" aria-haspopup="menu" aria-expanded={menuOpen} onclick={() => (menuOpen = !menuOpen)} disabled={imageBusy}>
				{imageBusy ? 'Preparing image…' : 'Download'}<span class="caret" aria-hidden="true"></span>
			</button>
			{#if menuOpen}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div class="menu" role="menu" tabindex="-1" onkeydown={(e) => e.key === 'Escape' && (menuOpen = false)}>
					<button role="menuitem" onclick={downloadImage}><b>Image</b><span>JPG · wheel and table</span></button>
					<button role="menuitem" onclick={download}><b>Text for AI</b><span>.txt · chart and prompt</span></button>
				</div>
			{/if}
		</div>
		<button class="ghost" onclick={() => (confirmShare = true)}>{copied === 'link' ? 'Link copied' : 'Share link'}</button>
	</div>
	{#if imageError}<p class="warn">{imageError}</p>{/if}
	{#if confirmShare}
		<div class="confirm" role="alertdialog" aria-label="Share link">
			<p>Anyone with this link will see this birth data</p>
			<div class="row2">
				<button class="ghost" onclick={() => (confirmShare = false)}>Cancel</button>
				<button class="ghost strong" onclick={shareLink}>Copy link</button>
			</div>
		</div>
	{/if}
	<button class="deep" onclick={() => { deepOpen = true; track('click_deep_reading'); }}>
		<span>Deep reading, year ahead, compatibility</span><em>$3</em>
	</button>
	<button class="edit" onclick={onedit}>Edit details</button>
</div>

<DeepReadingModal bind:open={deepOpen} />

<style>
	.result { animation: rise 0.7s ease both; }
	@keyframes rise { from { opacity: 0; transform: translateY(0.625rem); } to { opacity: 1; transform: none; } }
	.big3 { list-style: none; padding: 0; margin: 0 0 0.875rem; }
	.big3 li { display: flex; align-items: baseline; gap: 0.75rem; font: 400 clamp(1.6875rem, 2.8vw, 2.25rem)/1.22 'Cormorant Garamond', serif; }
	.big3 small { font: 600 0.625rem 'Instrument Sans', sans-serif; letter-spacing: 0.13em; text-transform: uppercase; color: var(--dim); width: 3.25rem; flex: none; }
	.blurb { color: var(--dim); margin: 0 0 0.875rem; max-width: 42ch; font-size: 0.875rem; }
	.warn { color: var(--hard); font-size: 0.8125rem; margin: 0 0 0.625rem; }
	.note { color: var(--metal); font-size: 0.75rem; margin: 0 0 0.625rem; }
	.topic { display: flex; align-items: center; justify-content: space-between; gap: 0.625rem; font-size: 0.75rem; color: var(--dim); margin-bottom: 0.5rem; }
	.topic select { background-color: var(--bg); color: var(--ink); border: 1px solid var(--line); border-radius: 0.1875rem; padding: 0.375rem 0.625rem; font: 500 0.8125rem 'Instrument Sans', sans-serif; }
	.primary { width: 100%; padding: 0.9375rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); display: flex; flex-direction: column; gap: 2px; align-items: center; }
	.primary span { font-weight: 400; font-size: 0.6875rem; opacity: 0.8; }
	.row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; margin-top: 0.5rem; }
	.menu-wrap { position: relative; display: grid; }
	.menu-btn { display: flex; align-items: center; justify-content: center; gap: 0.5rem; }
	.caret { width: 0.4375rem; height: 0.4375rem; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: translateY(-0.125rem) rotate(45deg); }
	.menu { position: absolute; left: 0; right: 0; top: calc(100% + 0.375rem); z-index: 20; display: grid; padding: 0.3125rem; background: var(--panel); border: 1px solid var(--line); border-radius: 0.5rem; box-shadow: 0 1rem 2.5rem color-mix(in srgb, var(--bg) 80%, transparent); animation: menu-in 0.18s ease-out both; }
	.menu button { display: grid; text-align: left; gap: 0.125rem; padding: 0.625rem 0.75rem; background: none; border: 0; border-radius: 0.3125rem; color: var(--ink); font: 400 0.875rem 'Instrument Sans', sans-serif; }
	.menu button:hover, .menu button:focus-visible { background: color-mix(in srgb, var(--metal) 14%, transparent); transform: none; }
	.menu b { font-weight: 600; }
	.menu span { font-size: 0.75rem; color: var(--dim); }
	@keyframes menu-in { from { opacity: 0; transform: translateY(-0.25rem); } to { opacity: 1; transform: none; } }
	.ghost { padding: 0.75rem 0.625rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.ghost:hover { border-color: var(--metal); }
	.ghost.strong { border-color: var(--metal); color: var(--metal); }
	.confirm { margin-top: 0.5rem; padding: 0.75rem; border: 1px solid var(--line); border-radius: 0.25rem; background: var(--panel); font-size: 0.8125rem; }
	.confirm p { margin: 0; }
	.deep { width: 100%; margin-top: 0.5rem; padding: 0.75rem; background: transparent; border: 1px solid var(--metal); color: var(--metal); display: flex; justify-content: space-between; align-items: center; gap: 0.625rem; text-align: left; }
	.deep em { font: 500 0.8125rem 'IBM Plex Mono', monospace; font-style: normal; }
	.edit { display: block; margin: 0.875rem auto 0; background: none; border: 0; color: var(--dim); font: 400 0.75rem 'Instrument Sans', sans-serif; text-decoration: underline; text-underline-offset: 0.1875rem; }
	.edit:hover { color: var(--metal); transform: none; }
</style>
