<script lang="ts">
	import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { dateEcho } from '$lib/time/dates';
	import type { Chart } from '$lib/astro/types';
	import { track } from '$lib/analytics';
	import { chartSummary } from '$lib/content/placements';
	import { buildAiText, txtFilename, TOPICS, type ExportMeta, type Topic } from '$lib/export/aiText';
	import { aiUrl, type AiTarget } from '$lib/export/aiLinks';
	import type { ShareState } from '$lib/share/link';
	import { chartUrl, shareFragment } from '$lib/share/short';
	import { shareText } from '$lib/share/social';
	import { PreparedPictures, type Pictures } from '$lib/share/prepared';
	import {
		DEFAULT_CHOICE, planDesktop, planSheet, shareEnv, shareMode, toggleChoice,
		type DesktopTarget, type Format, type ShareChoice, type ShareEnv
	} from '$lib/share/sharePlan';
	import { copyText } from '$lib/ui/clipboard';
	import { siReddit, siX } from 'simple-icons';
	import { tick, untrack } from 'svelte';
	import { slide } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { downloadBlob, downloadText } from '$lib/ui/download';
	import DeepReadingModal from './DeepReadingModal.svelte';

	let {
		chart, meta, share, mismatch, onedit, onexpand, onnew, onsettle, still = false, shared = false
	}: {
		chart: Chart; meta: ExportMeta; share: ShareState; mismatch: boolean; onedit: () => void;
		/** Opened from a share link: appear as is, without the fade-in. */
		still?: boolean;
		/** Someone else's chart from a share link: say so, and offer a way to cast your own. */
		shared?: boolean;
		onnew?: () => void;
		/** true just before a drawer opens, false once the last one has finished closing. */
		onexpand?: (open: boolean) => void;
		/** Ends the wheel's build animation, so a picture taken from it shows the finished chart. */
		onsettle?: () => void;
	} = $props();

	const msg = $derived(i18n.m);
	let topic = $state<Topic>('personality');
	let copied = $state('');
	let deepOpen = $state(false);

	const big3 = $derived(
		(chart.input.timeKnown ? (['sun', 'moon', 'asc'] as const) : (['sun', 'moon'] as const)).map((id) => {
			const p = chart.points.find((x) => x.id === id)!;
			return { label: id === 'asc' ? msg.result.rising : id === 'sun' ? msg.result.sun : msg.result.moon, sign: p.sign };
		})
	);
	/** "10 March 1990, 09:15 · Kyiv, Kyiv City, Ukraine" for the shared-chart caption. */
	const sharedLine = $derived.by(() => {
		return `${dateEcho(meta.date, LOCALE_INFO[i18n.locale].intl)}${meta.time ? `, ${meta.time}` : ''} · ${meta.placeLabel}`;
	});
	let flashTimer: ReturnType<typeof setTimeout> | undefined;
	const flash = (what: string, ms = 2200) => {
		copied = what;
		clearTimeout(flashTimer);
		flashTimer = setTimeout(() => (copied = ''), ms);
	};

	// The chart and prompt for an AI; ChatGPT and Perplexity get it in their link and answer at once.
	const aiText = $derived(buildAiText(chart, meta, topic, msg));
	async function copyAi() {
		if (await copyText(aiText)) flash('ai');
		track('copy_ai', { topic });
	}
	/**
	 * The text is also copied on the same tap: Gemini takes nothing from a link, and ChatGPT does not always
	 * send it either (for visitors who are not signed in it sometimes opens an empty chat). A note says to paste.
	 */
	function askAi(target: AiTarget) {
		void copyText(aiText).then((ok) => ok && flash('paste', 10000));
		track('ask_ai', { topic, target });
	}
	let openMenu = $state<'download' | 'share' | null>(null);
	let imageBusy = $state(false);
	let imageError = $state('');
	const toggle = (m: 'download' | 'share') => {
		if (openMenu === null) onexpand?.(true);
		// Both menus make a picture of the wheel: it must not be caught halfway through drawing.
		if (openMenu !== m) onsettle?.();
		if (m === 'share' && openMenu !== 'share') openShare();
		openMenu = openMenu === m ? null : m;
	};
	const closed = () => openMenu === null && onexpand?.(false);
	const drop = { duration: 260, easing: cubicOut };

	/** On a computer only the networks whose new-post page is worth opening; on a phone the system sheet has them all. */
	const DESKTOP: { id: DesktopTarget; name: string; icon: string }[] = [
		{ id: 'reddit', name: 'Reddit', icon: siReddit.path },
		{ id: 'x', name: 'X', icon: siX.path }
	];
	const FORMATS: Format[] = ['tall', 'instagram'];
	// Line icons, drawn with a stroke (geometry after Feather Icons, MIT).
	const LINK_ICON = 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71';
	const MORE_ICON = 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13';
	const DOWNLOAD_ICON = 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3';
	const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
	const text = $derived.by(() => {
		const name = (id: 'sun' | 'moon' | 'asc') => msg.signs[chart.points.find((p) => p.id === id)!.sign];
		return shareText({ sun: name('sun'), moon: name('moon'), rising: chart.input.timeKnown ? name('asc') : undefined }, msg);
	});
	// Built only while the share menu is open: it reads `location`, and the links need it in their href.
	const shareUrl = $derived(openMenu === 'share' ? buildShareUrl() : '');

	// The Share menu: what to share (ticks), the device (env), and the pictures prepared before the tap.
	let choice = $state<ShareChoice>({ ...DEFAULT_CHOICE });
	let env = $state<ShareEnv>({ fileSheet: false, touch: false });
	let note = $state('');
	let noteTimer: ReturnType<typeof setTimeout> | undefined;
	let menuOpens = $state(0);
	let picturesSettled = $state(0);
	/** Every time the menu opens: the default ticks, a fresh look at the device, new pictures. */
	function openShare() {
		choice = { ...DEFAULT_CHOICE };
		env = shareEnv();
		note = '';
		menuOpens++;
	}
	// New pictures on every opening, and again if the chart or the language changes while the menu is open.
	const prepared = $derived.by(() => {
		void [menuOpens, chart, meta, msg];
		return new PreparedPictures(() => picturesSettled++);
	});
	/** The "hide" flag the pictures are wanted for; null while the menu is closed or "Image" is off. */
	const wantHidden = $derived(openMenu === 'share' && choice.image ? choice.hide : null);
	$effect(() => {
		const hidden = wantHidden;
		const p = prepared;
		if (hidden === null || p.has(hidden)) return;
		untrack(() => p.request(hidden, buildPictures));
	});
	const pictures = $derived.by(() => {
		void picturesSettled;
		return wantHidden === null ? null : prepared.get(wantHidden);
	});
	const picturesFailed = $derived.by(() => {
		void picturesSettled;
		return wantHidden !== null && prepared.failed(wantHidden);
	});
	const mode = $derived(shareMode(env));
	/** The picture is still being made: buttons that hand it over wait for it. */
	const waiting = $derived(openMenu === 'share' && choice.image && !pictures && !picturesFailed);
	/** "More apps" on a computer: where its share sheet takes the picture, or just text when there is none. */
	const moreApps = $derived(env.fileSheet || (!choice.image && canNativeShare));

	/** Both pictures for one "hide" flag, as files ready to hand to the share sheet or the download. */
	async function buildPictures(hidden: boolean): Promise<Pictures> {
		// Opening the menu has just ended the wheel's animation; let the page draw that last frame before reading it.
		await tick();
		const wheel = document.querySelector('.stage svg')?.outerHTML;
		const [c, mt, m, locale] = [chart, meta, msg, i18n.locale];
		if (!wheel) throw new Error('share: the wheel is not on the page');
		// Loaded when the menu opens, never on page load.
		const { buildChartSvg, buildInstagramSvg, imageFilename, LIGHT_COLORS, svgToJpeg } = await import('$lib/export/chartImage');
		const opts = { hideBirthData: hidden };
		const tall = buildChartSvg(c, mt, wheel, LIGHT_COLORS, m, locale, opts);
		const insta = buildInstagramSvg(c, mt, wheel, LIGHT_COLORS, m, locale, opts);
		const [tallJpeg, instaJpeg] = await Promise.all([
			svgToJpeg(tall.svg, tall.width, tall.height),
			svgToJpeg(insta.svg, insta.width, insta.height)
		]);
		return {
			tall: new File([tallJpeg], imageFilename(mt, { hidden }), { type: 'image/jpeg' }),
			instagram: new File([instaJpeg], imageFilename(mt, { hidden, variant: 'instagram' }), { type: 'image/jpeg' })
		};
	}

	function tickBox(key: 'image' | 'text', box: HTMLInputElement) {
		choice = toggleChoice(choice, key);
		// Unticking the last one is refused: put the tick back.
		box.checked = choice[key];
		note = '';
	}
	function showNote(message: string) {
		note = message;
		clearTimeout(noteTimer);
		noteTimer = setTimeout(() => (note = ''), 4000);
	}

	const shareProps = (network: string) => ({ network, format: choice.format, text: String(choice.text), hidden: String(choice.hide) });

	/*
	 * The share buttons are synchronous on purpose, with the pictures prepared beforehand: browsers (iPhone Safari
	 * above all) allow the share sheet, a new tab and the clipboard only right after the tap, so nothing may be
	 * awaited before those calls.
	 */

	/** The system share sheet with the picked picture and, when ticked, the text and link. */
	function shareSheet() {
		const plan = planSheet(choice);
		const data: ShareData = { title: msg.share.nativeTitle };
		if (plan.picture) {
			const ready = pictures;
			if (!ready) return;
			data.files = [ready[plan.picture]];
		}
		if (plan.withText) Object.assign(data, { text, url: shareUrl });
		track('share_image', shareProps('sheet'));
		try {
			navigator.share(data).then(
				() => (openMenu = null),
				() => {} // Closed by the visitor, or not allowed here: the menu stays for another try.
			);
		} catch {
			// Refused at once (unsupported data): nothing to do.
		}
	}
	/** Computer: download the picture, then open the network's new-post page. */
	function shareDesktop(target: DesktopTarget) {
		const plan = planDesktop(target, choice, shareUrl, text);
		const file = plan.picture ? pictures?.[plan.picture] : null;
		if (plan.picture && !file) return;
		track('share_image', shareProps(target));
		// Copy before opening the tab: the clipboard is refused once the page has lost focus.
		if (plan.copyText) copyText(`${text} ${shareUrl}`).then((ok) => ok || showNote(msg.share.saved));
		if (file) downloadBlob(file.name, file);
		window.open(plan.open, '_blank', 'noopener');
		if (plan.note) showNote(msg.share[plan.note]);
	}
	function downloadPicture() {
		const file = pictures?.[choice.format];
		if (!file) return;
		downloadBlob(file.name, file);
		showNote(msg.share.saved);
		track('share_image', shareProps('download'));
	}
	async function copyShareText() {
		if (await copyText(`${text} ${shareUrl}`)) flash('text');
		track('share_social', { network: 'copy_text' });
	}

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
			const { buildChartSvg, LIGHT_COLORS, svgToJpeg, imageFilename } = await import('$lib/export/chartImage');
			const { svg, width, height } = buildChartSvg(chart, meta, wheel.outerHTML, LIGHT_COLORS, msg, i18n.locale);
			downloadBlob(imageFilename(meta), await svgToJpeg(svg, width, height));
			track('download_png');
		} catch {
			imageError = msg.result.imageError;
		} finally {
			imageBusy = false;
		}
	}

	function download() {
		openMenu = null;
		downloadText(txtFilename(meta), buildAiText(chart, meta, topic, msg));
		track('download_txt');
	}
	function buildShareUrl() {
		return chartUrl(location.origin, shareFragment(share));
	}
	async function copyLink() {
		if (await copyText(buildShareUrl())) flash('link');
		track('share_link');
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (openMenu = null)} />

<div class="result" class:still>
	{#if shared}<p class="shared"><span>{msg.result.sharedChart}</span>{sharedLine}</p>{/if}
	<ul class="big3">
		{#each big3 as b}
			<li><small>{b.label}</small><span><span class="sym {elementOf(b.sign)}">{SIGN_GLYPHS[b.sign]}</span> {msg.signs[b.sign]}</span></li>
		{/each}
	</ul>
	<p class="blurb">{chartSummary(i18n.texts, chart)}</p>

	{#if mismatch}<p class="warn">{msg.result.mismatch}</p>{/if}
	{#if chart.houseSystemUsed && chart.houseSystemUsed !== chart.input.settings.houseSystem}
		<p class="note">{msg.result.polarHouses}</p>
	{/if}
	{#if chart.moonUncertain}
		<p class="note">{msg.result.unknownTime}</p>
	{/if}

	<label class="topic">{msg.result.readingFocus}
		<select bind:value={topic}>
			{#each TOPICS as v}<option value={v}>{msg.topics[v]}</option>{/each}
		</select>
	</label>
	<a class="primary" href={aiUrl('chatgpt', aiText)} target="_blank" rel="noopener noreferrer" onclick={() => askAi('chatgpt')}>
		{msg.buttons.askAi}<span>{msg.buttons.askAiSub(msg.topics[topic])}</span>
	</a>
	<p class="other-ai">
		<span>{msg.buttons.aiOr}</span>
		<a href={aiUrl('perplexity', aiText)} target="_blank" rel="noopener noreferrer" onclick={() => askAi('perplexity')}>Perplexity</a>
		<a href={aiUrl('gemini', aiText)} target="_blank" rel="noopener noreferrer" onclick={() => askAi('gemini')}>Gemini</a>
		<button type="button" onclick={copyAi}>{msg.buttons.copyText}</button>
	</p>
	{#if copied === 'ai' || copied === 'paste'}
		<p class="note ai-note" role="status">{copied === 'paste' ? msg.buttons.aiPaste : msg.buttons.copiedAi}</p>
	{/if}
	<div class="row2">
		<button class="ghost menu-btn" class:on={openMenu === 'download'} aria-expanded={openMenu === 'download'} aria-controls="drawer-download" onclick={() => toggle('download')} disabled={imageBusy}>
			{imageBusy ? msg.buttons.preparingImage : msg.buttons.download}<span class="caret" aria-hidden="true"></span>
		</button>
		<button class="ghost menu-btn" class:on={openMenu === 'share'} aria-expanded={openMenu === 'share'} aria-controls="drawer-share" onclick={() => toggle('share')}>
			{msg.buttons.share}<span class="caret" aria-hidden="true"></span>
		</button>
	</div>
	<!-- The options open inside the card and push the rest down, rather than floating over it. -->
	{#if openMenu === 'download'}
		<div class="drawer" id="drawer-download" transition:slide={drop} onoutroend={closed}>
			<div class="choices">
				<button onclick={downloadImage}><b>{msg.download.image}</b><span>{msg.download.imageSub}</span></button>
				<button onclick={download}><b>{msg.download.text}</b><span>{msg.download.textSub}</span></button>
			</div>
		</div>
	{/if}
	{#if openMenu === 'share'}
		<div class="drawer" id="drawer-share" transition:slide={drop} onoutroend={closed}>
			<div class="ticks">
				<label class="check"><input type="checkbox" checked={choice.image} onchange={(e) => tickBox('image', e.currentTarget)} />{msg.share.image}</label>
				<label class="check"><input type="checkbox" checked={choice.text} onchange={(e) => tickBox('text', e.currentTarget)} />{msg.share.text}</label>
				{#if choice.image}
					<label class="check hide"><input type="checkbox" bind:checked={choice.hide} onchange={() => (note = '')} />{msg.share.hide}</label>
				{/if}
			</div>
			{#if choice.image}
				<!-- The tall picture, or the 4:5 one that Instagram's feed shows without cropping. -->
				<div class="format" role="radiogroup" aria-label={msg.share.formatLabel}>
					{#each FORMATS as f (f)}
						<label class="seg" class:on={choice.format === f}>
							<input type="radio" name="format" value={f} bind:group={choice.format} onchange={() => (note = '')} />
							{f === 'tall' ? msg.share.formatTall : msg.share.formatInstagram}
						</label>
					{/each}
				</div>
			{/if}
			{#if mode === 'sheet'}
				<!-- A phone: one button, the system sheet lists every app (Telegram, Instagram, Reddit, AirDrop…). -->
				<button class="share-main" disabled={waiting} onclick={shareSheet}>
					<svg class="line" viewBox="0 0 24 24" aria-hidden="true"><path d={MORE_ICON} /></svg>{waiting ? msg.buttons.preparingImage : `${msg.buttons.share}…`}
				</button>
			{:else}
				<div class="actions">
					{#if choice.image}
						<button class="act wide" disabled={waiting} onclick={downloadPicture}>
							<svg class="line" viewBox="0 0 24 24" aria-hidden="true"><path d={DOWNLOAD_ICON} /></svg>{msg.share.downloadImage}
						</button>
					{/if}
					{#each DESKTOP as d (d.id)}
						<button class="act" disabled={waiting} aria-label={msg.share.on(d.name)} onclick={() => shareDesktop(d.id)}>
							<svg viewBox="0 0 24 24" aria-hidden="true"><path d={d.icon} /></svg>{d.name}
						</button>
					{/each}
					{#if moreApps}
						<button class="act" disabled={waiting} onclick={shareSheet}>
							<svg class="line" viewBox="0 0 24 24" aria-hidden="true"><path d={MORE_ICON} /></svg>{msg.share.moreApps}
						</button>
					{/if}
				</div>
			{/if}
			<div class="links">
				<button class="copy" onclick={copyLink}>
					<svg class="line" viewBox="0 0 24 24" aria-hidden="true"><path d={LINK_ICON} /></svg>{copied === 'link' ? msg.buttons.copied : msg.buttons.copyLink}
				</button>
				{#if mode === 'desktop' && choice.text}
					<button class="copy" onclick={copyShareText}>{copied === 'text' ? msg.buttons.copied : msg.buttons.copyText}</button>
				{/if}
			</div>
			<p class="status" role="status">{picturesFailed ? msg.result.imageError : waiting ? msg.buttons.preparingImage : note}</p>
			<!-- Always: "Copy link" is here too, and the link always carries the birth data. -->
			<p class="privacy">{msg.share.privacy}</p>
		</div>
	{/if}
	{#if imageError}<p class="warn">{imageError}</p>{/if}
	<button class="deep" onclick={() => { deepOpen = true; track('click_deep_reading'); }}>
		<span>{msg.buttons.deep}</span><em>$3</em>
	</button>
	{#if shared && onnew}
		<button class="own" onclick={onnew}>{msg.buttons.makeOwn}</button>
	{/if}
	<button class="edit" onclick={onedit}>{msg.buttons.editDetails}</button>
</div>

<DeepReadingModal bind:open={deepOpen} />

<style>
	/* A slow fade-in that never blocks: the buttons work from the first frame. */
	.result { animation: rise 0.9s cubic-bezier(0.22, 1, 0.36, 1) both; }
	.big3 li { animation: rise 0.9s cubic-bezier(0.22, 1, 0.36, 1) both; }
	.big3 li:nth-child(2) { animation-delay: 0.12s; }
	.big3 li:nth-child(3) { animation-delay: 0.24s; }
	@keyframes rise { from { opacity: 0; transform: translateY(0.625rem); } to { opacity: 1; transform: none; } }
	.still, .still .big3 li { animation: none; }
	/* The label column is as wide as the longest label in this language (ASCENDANT, ASZENDENT, 上升…), shared
	   by all three rows through subgrid, so a sign never runs into its label. */
	.big3 { list-style: none; padding: 0; margin: 0 0 0.875rem; display: grid; grid-template-columns: max-content minmax(0, 1fr); column-gap: 0.875rem; }
	.big3 li { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: baseline; font: 400 clamp(1.6875rem, 2.8vw, 2.25rem)/1.22 var(--serif); }
	.big3 small { font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--dim); min-width: 3.25rem; }
	.blurb { color: var(--dim); margin: 0 0 0.875rem; max-width: 42ch; font-size: 0.875rem; }
	.warn { color: var(--hard); font-size: 0.8125rem; margin: 0 0 0.625rem; }
	.note { color: var(--metal); font-size: 0.75rem; margin: 0 0 0.625rem; }
	.topic { display: flex; align-items: center; justify-content: space-between; gap: 0.625rem; font-size: 0.75rem; color: var(--dim); margin-bottom: 0.75rem; }
	.topic select { background-color: var(--bg); color: var(--ink); border: 1px solid var(--line); border-radius: 0.1875rem; padding: 0.375rem 0.625rem; font: 500 0.8125rem var(--sans); }
	.primary { width: 100%; padding: 0.9375rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); display: flex; flex-direction: column; gap: 2px; align-items: center; }
	.primary span { font-weight: 400; font-size: 0.6875rem; opacity: 0.8; }
	a.primary { box-sizing: border-box; border-radius: 0.1875rem; font: 600 0.875rem var(--sans); text-decoration: none; text-align: center; transition: transform 0.15s; }
	a.primary:hover { transform: translateY(-1px); }
	/* The other AIs: one quiet line under the main button. */
	/* Spacing: more air between groups (AI · download/share · paid reading · edit) than inside one. */
	.other-ai { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.25rem 0.5rem; margin: 0.5rem 0 1rem; font-size: 0.75rem; color: var(--faint); }
	.other-ai a, .other-ai button { padding: 0.5rem 0.625rem; background: none; border: 0; color: var(--dim); font: 500 0.75rem var(--sans); text-decoration: underline; text-decoration-color: var(--line); text-underline-offset: 0.1875rem; }
	.other-ai a:hover, .other-ai button:hover { color: var(--metal); transform: none; }
	.ai-note { text-align: center; margin: -0.5rem 0 1rem; }
	.row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
	.menu-btn { display: flex; align-items: center; justify-content: center; gap: 0.5rem; }
	.caret { width: 0.4375rem; height: 0.4375rem; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: translateY(-0.125rem) rotate(45deg); transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1); }
	.menu-btn.on { border-color: var(--metal); }
	.menu-btn.on .caret { transform: translateY(0.125rem) rotate(225deg); }
	.drawer { margin-top: 0.5rem; padding: 0.3125rem; border: 1px solid var(--line); border-radius: 0.25rem; background: color-mix(in srgb, var(--bg) 45%, transparent); }
	.choices { display: grid; grid-template-columns: 1fr 1fr; gap: 0.25rem; }
	.drawer button { display: grid; text-align: left; gap: 0.125rem; padding: 0.625rem 0.75rem; background: none; border: 0; border-radius: 0.1875rem; color: var(--ink); font: 400 0.875rem var(--sans); }
	.drawer button:hover, .drawer button:focus-visible { background: color-mix(in srgb, var(--metal) 14%, transparent); transform: none; }
	.drawer b { font-weight: 600; }
	.drawer span { font-size: 0.75rem; color: var(--dim); }
	/* Share menu: format, then the actions, then the links; 8px steps, more room between the groups. */
	.format { display: flex; gap: 0.5rem; padding: 0.375rem 0.375rem 0.25rem; }
	.seg { position: relative; flex: 1; display: flex; align-items: center; justify-content: center; min-height: 2.5rem; padding: 0 0.75rem; border: 1px solid var(--line); border-radius: 0.1875rem; font: 500 0.8125rem var(--sans); color: var(--dim); text-align: center; cursor: pointer; }
	.seg input { position: absolute; opacity: 0; pointer-events: none; }
	.seg.on { border-color: var(--metal); color: var(--ink); background: color-mix(in srgb, var(--metal) 12%, transparent); }
	.seg:has(input:focus-visible) { outline: 2px solid var(--metal); outline-offset: 2px; }
	.drawer .share-main { display: flex; align-items: center; justify-content: center; gap: 0.625rem; width: calc(100% - 0.75rem); min-height: 3rem; margin: 0.625rem 0.375rem 0.25rem; border: 1px solid var(--metal); color: var(--metal); font: 600 0.9375rem var(--sans); }
	/* Download across the row; the networks side by side under it. */
	.actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(6rem, 1fr)); gap: 0.5rem; padding: 0.625rem 0.375rem 0.25rem; }
	.actions .wide { grid-column: 1 / -1; }
	.drawer .act { display: flex; align-items: center; justify-content: center; gap: 0.5rem; min-height: 2.5rem; padding: 0 0.75rem; border: 1px solid var(--line); font: 500 0.8125rem var(--sans); }
	.drawer .act:hover { border-color: var(--metal); }
	.drawer .act:disabled, .drawer .share-main:disabled { opacity: 0.5; cursor: default; }
	.links { display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0.375rem 0.375rem 0; }
	.drawer .copy { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.75rem; font-weight: 600; }
	.drawer svg { width: 1.125rem; height: 1.125rem; fill: currentColor; flex: none; }
	.drawer .copy svg { width: 1rem; height: 1rem; }
	.drawer svg.line { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
	/* What to share, as the form's "I don't know the birth time" checkbox. */
	.ticks { display: flex; flex-wrap: wrap; gap: 0.375rem 1.25rem; padding: 0.375rem 0.75rem 0.25rem; }
	.check { display: flex; align-items: center; gap: 0.5rem; font: 400 0.8125rem var(--sans); color: var(--dim); margin: 0; cursor: pointer; }
	.check input { width: auto; margin: 0; }
	.ticks .hide { flex-basis: 100%; }
	.status { margin: 0.125rem 0.75rem 0.25rem; font-size: 0.75rem; line-height: 1.4; color: var(--metal); }
	.status:empty { margin: 0; }
	.privacy { margin: 0.125rem 0.75rem 0.375rem; font-size: 0.6875rem; line-height: 1.4; color: var(--faint); }
	.ghost { padding: 0.75rem 0.625rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.ghost:hover { border-color: var(--metal); }
	.deep { width: 100%; margin-top: 1.25rem; padding: 0.75rem; background: transparent; border: 1px solid var(--metal); color: var(--metal); display: flex; justify-content: space-between; align-items: center; gap: 0.625rem; text-align: left; }
	.deep em { font: 500 0.8125rem var(--mono); font-style: normal; }
	.shared { margin: 0 0 0.875rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--line); font-size: 0.8125rem; color: var(--dim); }
	.shared span { display: block; margin-bottom: 0.25rem; font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--metal); }
	.own { width: 100%; margin-top: 0.5rem; padding: 0.75rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.own:hover { border-color: var(--metal); }
	.edit { display: block; margin: 1.25rem auto 0; background: none; border: 0; color: var(--dim); font: 400 0.75rem var(--sans); text-decoration: underline; text-underline-offset: 0.1875rem; }
	.edit:hover { color: var(--metal); transform: none; }
	/* Touch: 44px targets and 16px text in the select. */
	@media (pointer: coarse) {
		.topic select { min-height: 2.75rem; font-size: 1rem; }
		.ghost, .own { min-height: 2.75rem; }
		.seg, .drawer .act, .drawer .copy { min-height: 2.75rem; }
		.seg { font-size: 0.875rem; }
		.choices button { min-height: 2.75rem; }
		.check { min-height: 2.75rem; font-size: 0.875rem; gap: 0.625rem; }
		.check input { width: 1.25rem; height: 1.25rem; min-height: 0; margin: 0; }
		.ticks { row-gap: 0; }
		.edit { display: flex; align-items: center; min-height: 2.75rem; padding: 0 1rem; margin-top: 0.75rem; }
		/* Each AI link a full 44px target, with a gap so a thumb does not hit the neighbour. */
		.other-ai { gap: 0.25rem 0.75rem; margin: 0.375rem 0 0.875rem; font-size: 0.875rem; }
		.other-ai a, .other-ai button { display: inline-flex; align-items: center; min-height: 2.75rem; padding: 0 0.5rem; font-size: 0.875rem; }
		.row2 .ghost, .deep { min-height: 3rem; }
	}
</style>
