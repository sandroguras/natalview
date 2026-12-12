<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { track } from '$lib/analytics';
	import { PreparedPictures, type Pictures } from '$lib/share/prepared';
	import {
		SHARE_TARGETS, pagesFor, planShare, shareEnv, shareMode,
		type Format, type ShareTarget
	} from '$lib/share/sharePlan';
	import { copyImage, copyText } from '$lib/ui/clipboard';
	import { downloadBlob } from '$lib/ui/download';
	import { siFacebook, siInstagram, siReddit, siTelegram, siThreads, siWhatsapp, siX } from 'simple-icons';
	import Drawer from '$lib/ui/Drawer.svelte';
	import IncognitoTick from './IncognitoTick.svelte';
	import { incognito } from './incognito.svelte';
	import { untrack } from 'svelte';

	/**
	 * The Share drawer: the picture format, a logo for every network, Copy link and Download image. It exists only
	 * while open (the caller shows it in an {#if}): each opening starts with the standard format, a fresh look at the
	 * device and new pictures. The caller makes the pictures and the link; it passes a new `buildPictures` when
	 * what they show changes, which makes new pictures while the drawer is open.
	 */
	let {
		id, place, buildPictures, link, nativeTitle, privacy, warn = false, event = 'share_image', mode: chartMode, onclosed
	}: {
		id: string;
		place: 'top' | 'bottom';
		buildPictures: () => Promise<Pictures>;
		/** The link to share; read when it is needed, so it is never built while the drawer is shut. */
		link: () => string;
		nativeTitle: string;
		privacy: string;
		/** The privacy line in the warning colour. */
		warn?: boolean;
		/** The analytics event for a shared picture. */
		event?: 'share_image' | 'share_pair';
		/** Tells another page's chart apart in the events (the Vedic one); none for the Western chart and the pair. */
		mode?: 'vedic' | 'map';
		/** Once the closing animation has ended. */
		onclosed?: () => void;
	} = $props();

	const msg = $derived(i18n.m);

	/** Every network people look for, by its own logo: they recognise their network, not a generic button. */
	const NETS: Record<Exclude<ShareTarget, 'other'>, { name: string; icon: string }> = {
		instagram: { name: 'Instagram', icon: siInstagram.path },
		telegram: { name: 'Telegram', icon: siTelegram.path },
		whatsapp: { name: 'WhatsApp', icon: siWhatsapp.path },
		reddit: { name: 'Reddit', icon: siReddit.path },
		x: { name: 'X', icon: siX.path },
		facebook: { name: 'Facebook', icon: siFacebook.path },
		threads: { name: 'Threads', icon: siThreads.path }
	};
	const FORMATS: Format[] = ['tall', 'instagram'];
	// Line icons, drawn with a stroke (geometry after Feather Icons, MIT).
	const LINK_ICON = 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71';
	const MORE_ICON = 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13';
	const DOWNLOAD_ICON = 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3';
	const shareUrl = $derived(link());

	// The picture format, the device (env), and the pictures prepared before the tap.
	let format = $state<Format>('tall');
	let env = $state(shareEnv());
	let note = $state('');
	let noteTimer: ReturnType<typeof setTimeout> | undefined;
	let picturesSettled = $state(0);
	let copiedLink = $state(false);
	let linkTimer: ReturnType<typeof setTimeout> | undefined;
	// New pictures if what they show changes while the drawer is open.
	const prepared = $derived.by(() => {
		void [buildPictures, msg];
		return new PreparedPictures(() => picturesSettled++);
	});
	$effect(() => {
		const p = prepared;
		if (p.has()) return;
		untrack(() => p.request(buildPictures));
	});
	const pictures = $derived.by(() => {
		void picturesSettled;
		return prepared.get();
	});
	const picturesFailed = $derived.by(() => {
		void picturesSettled;
		return prepared.failed();
	});
	const mode = $derived(shareMode(env));
	/** The picture is still being made: buttons that hand it over wait for it. */
	const waiting = $derived(!pictures && !picturesFailed);
	/** "More apps" on a computer only where its share sheet takes the picture. */
	const targets = $derived(SHARE_TARGETS.filter((t) => t !== 'other' || mode === 'sheet' || env.fileSheet));

	function showNote(message: string) {
		note = message;
		clearTimeout(noteTimer);
		noteTimer = setTimeout(() => (note = ''), 4000);
	}

	const shareProps = (network: string) => ({ network, format, place, incognito: incognito.on ? 'yes' : 'no', ...(chartMode ? { mode: chartMode } : {}) });

	/*
	 * The share buttons are synchronous on purpose, with the pictures prepared beforehand: browsers (iPhone Safari
	 * above all) allow the share sheet, a new tab and the clipboard only right after the tap, so nothing may be
	 * awaited before those calls.
	 */

	/** What to press to paste, in the note after a picture is copied. */
	const pasteKeys = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘V' : 'Ctrl+V';

	/** One network icon: see planShare for what it does on this device. */
	async function shareTo(target: ShareTarget) {
		const action = planShare(target, format, mode, shareUrl, incognito.on);
		// Synchronous up to here on purpose: the phone's share sheet opens only right in the tap.
		if (action.kind === 'sheet') return openSheet(action.picture, action.link, target);
		const file = pictures?.[action.picture];
		if (!file) return;
		track(event, shareProps(target));
		// The clipboard first, the new tab after: a tab opened at once takes the focus, and the browser then
		// silently refuses to copy. The tap still counts for opening the tab a moment later.
		if (action.kind === 'paste') {
			const copied = await copyImage(Promise.resolve(file));
			if (!copied) downloadBlob(file.name, file);
			window.open(action.open, '_blank', 'noopener');
			showNote(copied ? msg.share.pasteNote(pasteKeys) : msg.share.savedDrop);
			return;
		}
		downloadBlob(file.name, file);
		window.open(action.open, '_blank', 'noopener');
		showNote(msg.share.savedDrop);
	}
	/**
	 * The system share sheet with the picture and the link. The link goes as text: every app that takes a
	 * caption with a picture takes text (some ignore a separate url).
	 */
	function openSheet(picture: Format, link: string | null, target: ShareTarget) {
		const ready = pictures;
		if (!ready) return;
		// Telegram and WhatsApp get a tall picture as its pages, where there are pages (pagesFor).
		const files = pagesFor(target, picture) && ready.pages?.length ? ready.pages : [ready[picture]];
		const data: ShareData = { title: nativeTitle, files };
		if (link) data.text = link;
		track(event, shareProps(target));
		try {
			// The menu stays open after a share: people send the chart to several chats one after another.
			navigator.share(data).catch(() => {
				// Closed by the visitor, or not allowed here: nothing to do.
			});
		} catch {
			// Refused at once (unsupported data): nothing to do.
		}
	}
	function downloadPicture() {
		const file = pictures?.[format];
		if (!file) return;
		downloadBlob(file.name, file);
		showNote(msg.share.saved);
		track(event, shareProps('download'));
	}
	/** Incognito: "Copy link" shows why it is inactive on hover and focus, and for a moment after a tap (phones have no hover). */
	let tipShown = $state(false);
	let tipTimer: ReturnType<typeof setTimeout> | undefined;
	async function copyLink() {
		// Incognito: the link carries the birth data, so there is none to copy; the tooltip says why.
		if (incognito.on) {
			tipShown = true;
			clearTimeout(tipTimer);
			tipTimer = setTimeout(() => (tipShown = false), 2200);
			return;
		}
		if (await copyText(link())) {
			copiedLink = true;
			clearTimeout(linkTimer);
			linkTimer = setTimeout(() => (copiedLink = false), 2200);
		}
		track('share_link', chartMode ? { place, mode: chartMode } : { place });
	}
</script>

<Drawer {id} {onclosed}>
	<IncognitoTick />
	<!-- The tall picture, or the 4:5 one that Instagram's feed shows without cropping. -->
	<div class="format" role="radiogroup" aria-label={msg.share.formatLabel}>
		{#each FORMATS as f (f)}
			<label class="seg" class:on={format === f}>
				<input type="radio" name="format-{place}" value={f} bind:group={format} onchange={() => (note = '')} />
				{f === 'tall' ? msg.share.formatTall : msg.share.formatInstagram}
			</label>
		{/each}
	</div>
	<!-- Every network by its logo. On a phone each opens the system share sheet (the line below says so); on
	     a computer each copies the picture and opens the network, the link already in the post. -->
	<div class="nets" style:--n={targets.length}>
		{#each targets as t (t)}
			{@const name = t === 'other' ? msg.share.moreApps : NETS[t].name}
			<button
				class="net"
				title={name}
				aria-label={t === 'other' ? name : msg.share.on(name)}
				disabled={waiting}
				onclick={() => shareTo(t)}
			>
				<svg class:line={t === 'other'} viewBox="0 0 24 24" aria-hidden="true"><path d={t === 'other' ? MORE_ICON : NETS[t].icon} /></svg>
			</button>
		{/each}
	</div>
	<!-- Always one line, so the drawer keeps its height: what will happen, or that the picture is coming. -->
	{#if waiting}
		<p class="hint">{msg.buttons.preparingImage}</p>
	{:else if mode === 'sheet'}
		<p class="hint">{msg.share.sheetHint}</p>
	{:else}
		<!-- Says what to do after the tap: paste. The keys drawn as a key, so they read as keys. -->
		{@const [before, after = ''] = msg.share.desktopHint(pasteKeys).split(pasteKeys)}
		<p class="hint">{before}<kbd>{pasteKeys}</kbd>{after}</p>
	{/if}
	<div class="links">
		<span class="tipwrap">
			<button
				class="copy" class:off={incognito.on} onclick={copyLink}
				aria-disabled={incognito.on} aria-describedby={incognito.on ? `${id}-incognito-tip` : undefined}
			>
				<svg class="line" viewBox="0 0 24 24" aria-hidden="true"><path d={LINK_ICON} /></svg>{copiedLink ? msg.buttons.copied : msg.buttons.copyLink}
			</button>
			{#if incognito.on}
				<span class="tip" class:shown={tipShown} id="{id}-incognito-tip" role="tooltip">{msg.share.incognitoOn}</span>
			{/if}
		</span>
		{#if mode === 'desktop'}
			<button class="copy" disabled={waiting} onclick={downloadPicture}>
				<svg class="line" viewBox="0 0 24 24" aria-hidden="true"><path d={DOWNLOAD_ICON} /></svg>{msg.share.downloadImage}
			</button>
		{/if}
	</div>
	<!-- No "preparing" line here: it showed for the first moments and then went, so the open drawer grew
	     and shrank by a line. The buttons wait (disabled, and the phone's button says so) instead. -->
	<p class="status" role="status">{picturesFailed ? msg.result.imageError : note}</p>
	<!-- The shared link and "Copy link" carry the birth data; in incognito neither goes out, and the tick says so. -->
	{#if !incognito.on}<p class="privacy" class:warn>{privacy}</p>{/if}
</Drawer>

<style>
	/* Share menu: format, then the actions, then the links; 8px steps, more room between the groups. */
	.format { display: flex; gap: 0.5rem; padding: 0.375rem 0.375rem 0.25rem; }
	.seg { position: relative; flex: 1; display: flex; align-items: center; justify-content: center; min-height: 2.5rem; padding: 0 0.75rem; border: 1px solid var(--line); border-radius: var(--control-radius); font: 500 0.8125rem var(--sans); color: var(--dim); text-align: center; cursor: pointer; }
	.seg input { position: absolute; opacity: 0; pointer-events: none; }
	.seg.on { border-color: var(--metal); color: var(--ink); background: color-mix(in srgb, var(--metal) 12%, transparent); }
	.seg:has(input:focus-visible) { outline: 2px solid var(--metal); outline-offset: 2px; }
	/* The network logos: one row on a computer; on a phone two rows of four, so each is a full 44px target. */
	.nets { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 0.375rem; padding: 0.625rem 0.375rem 0.125rem; }
	.nets .net { display: grid; place-items: center; height: 2.5rem; padding: 0; border: 1px solid var(--line); color: var(--ink); }
	.nets .net:hover { border-color: var(--metal); }
	.nets .net svg { width: 1.25rem; height: 1.25rem; }
	.nets .net:disabled { opacity: 0.4; cursor: default; }
	.nets .net:disabled:hover { border-color: var(--line); background: none; }
	.hint { margin: 0.375rem 0.75rem 0; font-size: 0.75rem; line-height: 1.4; color: var(--dim); }
	.hint kbd { display: inline-block; padding: 0 0.3125rem; border: 1px solid var(--line); border-bottom-width: 2px; border-radius: 0.25rem; font: 600 0.6875rem/1.45 var(--sans); color: var(--ink); }
	.links .copy:disabled { opacity: 0.5; cursor: default; }
	/* Incognito: "Copy link" stays in place but inactive; a tooltip above it says why, at once on hover. */
	.links .copy.off { opacity: 0.4; cursor: not-allowed; }
	.links .copy.off:hover { background: none; }
	.tipwrap { position: relative; display: flex; }
	.tip { position: absolute; left: 0.5rem; bottom: calc(100% + 0.375rem); z-index: 2; padding: 0.375rem 0.625rem; border-radius: 0.25rem; background: var(--ink); color: var(--bg); font: 500 0.75rem/1.3 var(--sans); white-space: nowrap; pointer-events: none; opacity: 0; transform: translateY(0.125rem); transition: opacity 0.12s, transform 0.12s; }
	.tip::after { content: ''; position: absolute; top: 100%; left: 1rem; border: 0.3125rem solid transparent; border-top-color: var(--ink); }
	.tipwrap:hover .tip, .copy:focus-visible + .tip, .tip.shown { opacity: 1; transform: none; }
	@media (prefers-reduced-motion: reduce) { .tip { transition: none; } }
	.links { display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0.375rem 0.375rem 0; }
	.links .copy { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.75rem; font-weight: 600; }
	.nets svg, .links svg { width: 1.125rem; height: 1.125rem; fill: currentColor; flex: none; }
	.links .copy svg { width: 1rem; height: 1rem; }
	.nets svg.line, .links svg.line { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
	.status { margin: 0.125rem 0.75rem 0.25rem; font-size: 0.75rem; line-height: 1.4; color: var(--metal); }
	.status:empty { margin: 0; }
	.privacy { margin: 0.125rem 0.75rem 0.375rem; font-size: 0.6875rem; line-height: 1.4; color: var(--faint); }
	.privacy.warn { color: var(--hard); }
	/* Touch: 44px targets. */
	@media (pointer: coarse) {
		.seg, .links .copy { min-height: 2.75rem; }
		.nets .net { height: 2.75rem; }
		.nets { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.5rem; }
		.seg { font-size: 0.875rem; }
	}
</style>
