<script lang="ts">
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import { track } from '$lib/analytics';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { readingFilename, readingText } from '$lib/reading/plainText';
	import type { AnyTopic } from '$lib/reading/session.svelte';
	import { closeReadingView, getReadingSession, takeOpener } from '$lib/reading/view';
	import { copyText } from '$lib/ui/clipboard';
	import { downloadText } from '$lib/ui/download';
	import ReadingBlock from './ReadingBlock.svelte';

	/**
	 * The reading, over the page: a full-screen sheet on phones, a book-width column over the dimmed chart on
	 * larger screens. Closed by ×, Escape, the dimmed area, or Back (it lives in the page's history).
	 */
	let { topics, topicName, onpick }: {
		/** The topics of the current mode (single or pair), for the "another side" buttons. */
		topics: readonly AnyTopic[];
		topicName: (t: AnyTopic) => string;
		/** Another topic picked inside the view: the page sets its select and starts that reading. */
		onpick: (t: AnyTopic) => void;
	} = $props();

	const msg = $derived(i18n.m);
	const reading = getReadingSession();
	const entry = $derived(reading.shown);
	const ctx = $derived(reading.context);
	const open = $derived(!!page.state.reading && !!entry && !!ctx);
	const title = $derived(entry ? (reading.mode === 'pair' ? msg.reading.titlePair : msg.reading.title)(topicName(entry.topic)) : '');
	const others = $derived(entry ? topics.filter((t) => t !== entry.topic) : []);

	let dialog = $state<HTMLDialogElement>();
	let scroller = $state<HTMLElement>();
	let copied = $state(false);

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			dialog.showModal();
			document.documentElement.style.overflow = 'hidden';
		} else if (!open && dialog.open) dialog.close();
	});

	/**
	 * However the dialog closed (Back, ×, or the browser closing it itself, as Chrome does on a second Escape),
	 * tidy up here and drop the history entry if it is still there, so the page scrolls and the button works again.
	 */
	function onClose() {
		document.documentElement.style.overflow = '';
		copied = false;
		takeOpener()?.focus({ preventScroll: true });
		closeReadingView();
	}

	// A new topic starts at its top.
	$effect(() => {
		void entry?.topic;
		void tick().then(() => scroller?.scrollTo({ top: 0 }));
	});

	function onCancel(e: Event) {
		// Escape: close through history, like Back.
		e.preventDefault();
		closeReadingView();
	}
	function onBackdrop(e: MouseEvent) {
		if (e.target === dialog) closeReadingView();
	}

	const plain = () => (entry && ctx && entry.summary !== null ? readingText({ sections: entry.sections, summary: entry.summary }, ctx, title, msg) : '');
	async function copy() {
		if (!entry) return;
		if (await copyText(plain())) {
			copied = true;
			setTimeout(() => (copied = false), 2200);
		}
		track('reading_save', { how: 'copy', topic: entry.topic, mode: reading.mode });
	}
	function save() {
		if (!entry) return;
		downloadText(readingFilename(reading.mode, entry.topic), plain());
		track('reading_save', { how: 'txt', topic: entry.topic, mode: reading.mode });
	}
</script>

<dialog bind:this={dialog} class="reading" aria-labelledby="reading-title" oncancel={onCancel} onclose={onClose} onclick={onBackdrop}>
	<div class="sheet">
		<header class="bar">
			<h2 id="reading-title">{title}</h2>
			<button type="button" class="x" aria-label={msg.reading.close} onclick={closeReadingView}>×</button>
		</header>
		<div class="body" bind:this={scroller}>
			{#if entry && ctx}
				<p class="notice">{msg.reading.notice}</p>

				{#if entry.status === 'failed' && entry.reason === 'busy'}
					<p class="message" role="status">{msg.reading.busy}</p>
				{:else if entry.status === 'failed' && entry.reason === 'unavailable'}
					<p class="message" role="status">{msg.reading.unavailable}</p>
				{:else}
					{#each entry.sections as section}<ReadingBlock {section} {ctx} />{/each}

					{#if entry.status === 'writing'}
						<p class="writing" role="status">{msg.reading.writing}</p>
					{:else if entry.status === 'failed'}
						<div class="stopped" role="status">
							<p>{msg.reading.stopped}</p>
							<button type="button" class="ghost" onclick={() => reading.retry()}>{msg.reading.retry}</button>
						</div>
					{:else}
						<section class="summary">
							<h3>{msg.reading.summary}</h3>
							<p>{entry.summary}</p>
						</section>
						<p class="disclaimer">{msg.reading.disclaimer}</p>

						<div class="keep">
							<p>{msg.reading.keep}</p>
							<div class="row">
								<button type="button" class="ghost" onclick={copy}>{copied ? msg.reading.copied : msg.reading.copy}</button>
								<button type="button" class="ghost" onclick={save}>{msg.reading.save}</button>
							</div>
						</div>

						{#if others.length}
							<div class="more">
								<p>{reading.mode === 'pair' ? msg.reading.morePair : msg.reading.more}</p>
								<div class="row">
									{#each others as t}<button type="button" class="ghost" onclick={() => onpick(t)}>{topicName(t)}</button>{/each}
								</div>
							</div>
						{/if}
					{/if}
				{/if}
			{/if}
		</div>
	</div>
</dialog>

<style>
	/* The dialog covers the window; the sheet inside it is what you see. A click on the dialog itself is the backdrop. */
	.reading { box-sizing: border-box; width: 100%; max-width: none; height: 100%; max-height: none; margin: 0; padding: 0; border: 0; background: transparent; color: var(--ink); }
	.reading::backdrop { background: color-mix(in srgb, var(--bg) 72%, transparent); backdrop-filter: blur(2px); }
	.sheet { box-sizing: border-box; display: flex; flex-direction: column; width: min(40rem, calc(100% - 2rem)); height: calc(100svh - 2rem); margin: 1rem auto 0; overflow: hidden; background: var(--panel); border: 1px solid var(--line); border-radius: 0.5rem; box-shadow: 0 1.5rem 4rem rgba(0, 0, 0, 0.35); animation: rise 0.28s cubic-bezier(0.2, 0.7, 0.2, 1); }
	@keyframes rise { from { opacity: 0; transform: translateY(0.75rem); } }

	.bar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.625rem 0.75rem 0.625rem 1.5rem; border-bottom: 1px solid var(--line); }
	h2 { margin: 0; font: 500 1.125rem/1.2 var(--serif); color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.x { flex: none; display: grid; place-items: center; width: 2.25rem; height: 2.25rem; padding: 0; background: none; border: 1px solid var(--line); border-radius: 50%; color: var(--ink); font: 400 1.25rem/1 var(--sans); }
	.x:hover { border-color: var(--metal); color: var(--metal); transform: none; }

	.body { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 1.5rem 1.5rem 2.5rem; }
	.notice { margin: 0 0 2rem; padding: 0.5rem 0.75rem; border-left: 2px solid var(--metal); background: color-mix(in srgb, var(--metal) 8%, transparent); color: var(--dim); font-size: 0.8125rem; line-height: 1.45; }
	.writing, .message { margin: 2rem 0 0; color: var(--dim); font-size: 0.9375rem; }
	.writing { animation: breathe 1.6s ease-in-out infinite; }
	@keyframes breathe { 50% { opacity: 0.45; } }
	.stopped { margin-top: 2rem; }
	.stopped p { margin: 0 0 0.75rem; color: var(--dim); }

	.summary { margin-top: 2.5rem; padding-top: 1.75rem; border-top: 1px solid var(--line); }
	.summary h3 { margin: 0 0 0.5rem; font: 500 1.25rem var(--serif); }
	.summary p { margin: 0; font-size: 1rem; line-height: 1.65; }
	.disclaimer { margin: 1.25rem 0 0; color: var(--faint); font-size: 0.8125rem; font-style: italic; }

	.keep, .more { margin-top: 2.25rem; }
	.keep p, .more p { margin: 0 0 0.625rem; color: var(--dim); font-size: 0.8125rem; }
	.row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
	.ghost { padding: 0.625rem 1rem; background: none; border: 1px solid var(--line); color: var(--ink); font: 500 0.875rem var(--sans); }
	.ghost:hover { border-color: var(--metal); color: var(--metal); }

	/* Phones (the page's own breakpoint): the sheet fills the screen. */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.sheet { width: 100%; height: 100dvh; margin: 0; border: 0; border-radius: 0; box-shadow: none; padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left); }
		.bar { padding-left: 1rem; }
		.body { padding: 1.25rem 1rem calc(2rem + env(safe-area-inset-bottom)); }
	}
	@media (pointer: coarse) {
		.x { width: 2.75rem; height: 2.75rem; }
		.ghost { min-height: 2.75rem; }
		.row .ghost { flex: 1 1 auto; }
	}
</style>
