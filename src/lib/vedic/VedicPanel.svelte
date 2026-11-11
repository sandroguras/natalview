<script lang="ts">
	import { onDestroy } from 'svelte';
	import { track } from '$lib/analytics';
	import type { ExportMeta } from '$lib/export/aiText';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { READING_TOPICS, type ReadingTopic } from '$lib/reading/types';
	import ReadingButton from '$lib/result/ReadingButton.svelte';
	import type { ShareState } from '$lib/share/link';
	import { dateEcho } from '$lib/time/dates';
	import { copyText } from '$lib/ui/clipboard';
	import DashaBlock from './DashaBlock.svelte';
	import type { VedicChart } from './types';
	import { vedicFragment, vedicUrl } from './vedicLink';

	/**
	 * The Vedic result beside the chart: who it is for when it came from a link, what an unknown birth time leaves
	 * out, the reading, and the ways on (copy the link, edit the details, cast your own).
	 */
	let {
		chart, meta, share, shared, topic = $bindable(), onedit, onnew
	}: {
		chart: VedicChart; meta: ExportMeta; share: ShareState;
		/** Someone else's chart from a link: say so, and offer a way to cast your own. */
		shared: boolean;
		/** The reading focus, shared with the reading button under the table. */
		topic: ReadingTopic;
		onedit: () => void;
		onnew: () => void;
	} = $props();
	const m = $derived(i18n.m);

	/** "10 March 1990, 09:15 · Kyiv, Ukraine", as the Western shared chart says it. */
	const sharedLine = $derived(`${dateEcho(meta.date, LOCALE_INFO[i18n.locale].intl)}${meta.time ? `, ${meta.time}` : ''} · ${meta.placeLabel}`);
	/** Houses from the Moon, or none at all, when the birth time is unknown. */
	const houseNote = $derived(chart.timeKnown ? null : chart.houseBase === 'moon' ? m.vedic.unknown.chandra : chart.houseBase === null ? m.vedic.unknown.noHouses : null);

	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(timer));

	async function copyLink() {
		// Counted only when the link really reached the clipboard.
		if (!(await copyText(vedicUrl(location.origin, vedicFragment(share))))) return;
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 2000);
		track('share_link', { mode: 'vedic' });
	}
</script>

<div class="result">
	{#if shared}<p class="shared"><span>{m.vedic.sharedChart}</span>{sharedLine}</p>{/if}

	<DashaBlock {chart} birthYear={Number(meta.date.slice(0, 4))} birthMonth={Number(meta.date.slice(5, 7))} />

	{#if houseNote}<p class="note">{houseNote}</p>{/if}
	{#if !chart.timeKnown}<p class="note">{m.vedic.unknown.noDasha}</p>{/if}

	<!-- The reading works with or without a birth time: without one it rests on what holds all day. -->
	<ReadingButton mode="single" topics={READING_TOPICS} bind:topic topicName={(t) => m.topics[t]} place="top" />

	<button class="copy" onclick={copyLink}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
		<span aria-live="polite">{copied ? m.vedic.copied : m.vedic.copyLink}</span>
	</button>
	{#if shared}<button class="own" onclick={onnew}>{m.buttons.makeOwn}</button>{/if}
	<button class="edit" onclick={onedit}>{m.buttons.editDetails}</button>
</div>

<style>
	/* The Western result panel's look: the shared caption, quiet notes, outlined buttons, "Edit details" as a link. */
	.shared { margin: 0 0 0.875rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--line); font-size: 0.8125rem; color: var(--dim); }
	.shared span { display: block; margin-bottom: 0.25rem; font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--metal); }
	.note { color: var(--metal); font-size: 0.75rem; margin: 0 0 0.625rem; }
	.note + .copy, .shared + .copy { margin-top: 0.5rem; }
	.copy { width: 100%; padding: 0.75rem; display: flex; align-items: center; justify-content: center; gap: 0.5rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.copy:hover { border-color: var(--metal); }
	.copy svg { width: 1.125rem; height: 1.125rem; flex: none; fill: none; stroke: var(--metal); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
	.own { width: 100%; margin-top: 0.5rem; padding: 0.75rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.own:hover { border-color: var(--metal); }
	.edit { display: block; margin: 1.25rem auto 0; background: none; border: 0; color: var(--dim); font: 400 0.75rem var(--sans); text-decoration: underline; text-underline-offset: 0.1875rem; }
	.edit:hover { color: var(--metal); transform: none; }
	/* Touch: 44px targets. */
	@media (pointer: coarse) {
		.copy { min-height: 3rem; }
		.own { min-height: 2.75rem; }
		.edit { display: flex; align-items: center; min-height: 2.75rem; padding: 0 1rem; margin-top: 0.75rem; }
	}
</style>
