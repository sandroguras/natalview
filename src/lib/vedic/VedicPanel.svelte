<script lang="ts">
	import { onDestroy } from 'svelte';
	import { track } from '$lib/analytics';
	import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import type { ExportMeta } from '$lib/export/aiText';
	import { markOwnLink } from '$lib/form/draft';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { READING_TOPICS, type ReadingTopic } from '$lib/reading/types';
	import ReadingButton from '$lib/result/ReadingButton.svelte';
	import type { ShareState } from '$lib/share/link';
	import { tabSwitchProps } from '$lib/share/pairState';
	import { dateEcho } from '$lib/time/dates';
	import { copyText } from '$lib/ui/clipboard';
	import { eitherOf } from './names';
	import PeriodNow from './PeriodNow.svelte';
	import { vedicSummary } from './summary';
	import type { VedicChart } from './types';
	import { vedicFragment, vedicUrl } from './vedicLink';

	/**
	 * The Vedic result beside the chart: who it is for when it came from a link, the big three and the period now,
	 * what an unknown birth time leaves out, the reading, and the ways on (copy the link, the same birth as a
	 * Western chart, edit the details, cast your own).
	 */
	let {
		chart, meta, share, shared, westernHref, nowJd, still = false, topic = $bindable(), onedit, onnew
	}: {
		chart: VedicChart; meta: ExportMeta; share: ShareState;
		/** Opened from a link: appear as is, without the fade-in. */
		still?: boolean;
		/** "Now" as the page read it after mount (null before), shared with the periods timeline. */
		nowJd: number | null;
		/** The home page with this birth in its address, in the visitor's Western settings. */
		westernHref: string;
		/** Someone else's chart from a link: say so, and offer a way to cast your own. */
		shared: boolean;
		/** The reading focus, shared with the reading button under the table. */
		topic: ReadingTopic;
		onedit: () => void;
		onnew: () => void;
	} = $props();
	const m = $derived(i18n.m);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);

	/**
	 * The home panel's big three, the Vedic way: lagna, Moon sign, Moon's nakshatra. Without a birth time there is
	 * no lagna, and a Moon that may change sign or nakshatra that day shows every candidate, as the table does.
	 */
	const big3 = $derived.by(() => {
		const moon = chart.grahas.find((g) => g.id === 'moon')!;
		const signRow = (label: string, signs: number[]) => ({ label, signs, text: eitherOf(signs.map((s) => m.signs[s]), m, intl) });
		return [
			...(chart.lagna ? [signRow(m.vedic.lagna, chart.lagna.signs)] : []),
			signRow(m.result.moon, moon.signs),
			{ label: m.vedic.table.nakshatra, signs: [] as number[], text: eitherOf(moon.nakshatras.map((n) => m.vedic.nakshatras[n]), m, intl) }
		];
	});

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

<div class="result" class:still>
	{#if shared}<p class="shared"><span>{m.vedic.sharedChart}</span>{sharedLine}</p>{/if}

	<ul class="big3">
		{#each big3 as b, i (i)}
			<li>
				<small>{b.label}</small>
				<!-- A space after the glyph, as the home panel's big three has between glyph and name. -->
				<span>{#if b.signs.length}<span class="sym {elementOf(b.signs[0])}" class:unsure={b.signs.length > 1} aria-hidden="true">{SIGN_GLYPHS[b.signs[0]]}</span>{' '}{/if}{b.text}</span>
			</li>
		{/each}
	</ul>
	<p class="blurb">{vedicSummary(i18n.texts, chart)}</p>

	<PeriodNow {chart} {nowJd} {still} birthYear={Number(meta.date.slice(0, 4))} birthMonth={Number(meta.date.slice(5, 7))} />

	{#if houseNote}<p class="note">{houseNote}</p>{/if}
	{#if !chart.timeKnown}<p class="note">{m.vedic.unknown.noDasha}</p>{/if}

	<!-- The reading works with or without a birth time: without one it rests on what holds all day. -->
	<ReadingButton mode="single" topics={READING_TOPICS} bind:topic topicName={(t) => m.topics[t]} place="top" />

	<button class="copy" onclick={copyLink}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
		<span aria-live="polite">{copied ? m.vedic.copied : m.vedic.copyLink}</span>
	</button>
	{#if shared}<button class="own" onclick={onnew}>{m.buttons.makeOwn}</button>{/if}
	<!-- A full page load: the home page reads the birth from its address. The visitor's own chart is marked as
	     theirs on the way, so it does not arrive as a shared one; someone else's stays shared. -->
	<a class="western" href={westernHref} data-sveltekit-reload onclick={() => { if (!shared) markOwnLink(westernHref); track('tab_switch', tabSwitchProps('single', 'click')); }}>{m.vedic.toWestern}</a>
	<button class="edit" onclick={onedit}>{m.buttons.editDetails}</button>
</div>

<style>
	/* The home result panel's entrance: a slow fade-in that never blocks (the buttons work from the first frame),
	   then the big three flaring up one after another, each sign's glyph in a burst of its element's colour. */
	.result { animation: rise 0.9s cubic-bezier(0.22, 1, 0.36, 1) both; }
	@keyframes rise { from { opacity: 0; transform: translateY(0.625rem); } to { opacity: 1; transform: none; } }
	.big3 li { animation: sign-in 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: var(--d); }
	.big3 li .sym { display: inline-block; animation: sign-flare 1.8s ease-out both; animation-delay: var(--d); }
	.big3 li:nth-child(1) { --d: 0.25s; }
	.big3 li:nth-child(2) { --d: 0.65s; }
	.big3 li:nth-child(3) { --d: 1.05s; }
	@keyframes sign-in {
		from { opacity: 0; filter: blur(0.375rem); transform: translateY(0.375rem); }
		to { opacity: 1; filter: none; transform: none; }
	}
	@keyframes sign-flare {
		0% { opacity: 0; transform: scale(5); text-shadow: 0 0 4rem currentColor, 0 0 1.75rem currentColor, 0 0 0.675rem currentColor; }
		30% { opacity: 1; transform: scale(1.52); text-shadow: 0 0 3.5rem currentColor, 0 0 1.55rem currentColor, 0 0 0.45rem currentColor; }
		55% { transform: scale(1); text-shadow: 0 0 2.25rem currentColor, 0 0 0.875rem currentColor; }
		100% { text-shadow: 0 0 0 transparent; }
	}
	.still, .still .big3 li, .still .big3 li .sym { animation: none; }
	/* The Western result panel's look: the shared caption, quiet notes, outlined buttons, "Edit details" as a link. */
	.shared { margin: 0 0 0.875rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--line); font-size: 0.8125rem; color: var(--dim); }
	.shared span { display: block; margin-bottom: 0.25rem; font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--metal); }
	/* The home panel's big three: label column as wide as the longest label, sign in serif. */
	.big3 { list-style: none; padding: 0; margin: 0 0 0.875rem; display: grid; grid-template-columns: max-content minmax(0, 1fr); column-gap: 0.875rem; }
	.big3 li { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: baseline; font: 400 clamp(1.6875rem, 2.8vw, 2.25rem)/1.22 var(--serif); }
	.big3 small { font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--dim); min-width: 3.25rem; }
	.unsure { opacity: 0.6; }
	/* The home panel's short paragraph: the first sentences about the lagna, the Moon and the Sun. */
	.blurb { color: var(--dim); margin: 0 0 0.875rem; max-width: 42ch; font-size: 0.875rem; }
	.blurb:empty { display: none; }
	.note { color: var(--metal); font-size: 0.75rem; margin: 0 0 0.625rem; }
	.copy { width: 100%; padding: 0.75rem 0.625rem; display: flex; align-items: center; justify-content: center; gap: 0.5rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.copy:hover { border-color: var(--metal); }
	.copy svg { width: 1.125rem; height: 1.125rem; flex: none; fill: none; stroke: var(--metal); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
	.own { width: 100%; margin-top: 0.5rem; padding: 0.75rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.own:hover { border-color: var(--metal); }
	.edit { display: block; margin: 1.25rem auto 0; background: none; border: 0; color: var(--dim); font: 400 0.75rem var(--sans); text-decoration: underline; text-underline-offset: 0.1875rem; }
	.edit:hover { color: var(--metal); transform: none; }
	/* "Open as a Western chart": the same quiet link as "Edit details", just above it. */
	.western { display: block; width: fit-content; margin: 1.25rem auto 0; color: var(--dim); font: 400 0.75rem var(--sans); text-decoration: underline; text-underline-offset: 0.1875rem; }
	.western:hover { color: var(--metal); }
	.western:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	.western + .edit { margin-top: 0.5rem; }
	/* Touch: 44px targets. */
	@media (pointer: coarse) {
		.copy { min-height: 3rem; }
		.own { min-height: 2.75rem; }
		.edit { display: flex; align-items: center; min-height: 2.75rem; padding: 0 1rem; margin-top: 0.75rem; }
		.western { display: flex; align-items: center; min-height: 2.75rem; padding: 0 1rem; margin-top: 0.75rem; }
		.western + .edit { margin-top: 0; }
	}
</style>
