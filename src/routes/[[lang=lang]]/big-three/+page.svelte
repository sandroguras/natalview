<script lang="ts">
	import { onMount } from 'svelte';
	import { track } from '$lib/analytics';
	import { initEphemeris } from '$lib/astro/ephemeris';
	import { DEFAULT_SETTINGS } from '$lib/astro/types';
	import BigThreeResult from '$lib/bigthree/BigThreeResult.svelte';
	import { castBigThree, summarize, type BigThree } from '$lib/bigthree/bigThree';
	import DoubleZodiac from '$lib/bigthree/DoubleZodiac.svelte';
	import { BIG_WHEEL_MS, bigWheelTotal } from '$lib/bigthree/wheelGeometry';
	import type { ExportMeta } from '$lib/export/aiText';
	import BirthForm from '$lib/form/BirthForm.svelte';
	import { takeDraft, takeOwnLink } from '$lib/form/draft';
	import type { BirthFormValue } from '$lib/form/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { resolveSharedPlace } from '$lib/places/sharedPlace';
	import { onScreen } from '$lib/share/current.svelte';
	import type { ShareState } from '$lib/share/link';
	import { parseShort, shareFragment } from '$lib/share/short';
	import Footer from '$lib/ui/Footer.svelte';
	import { isPhoneLayout } from '$lib/ui/layout';
	import LearnSection from '$lib/ui/LearnSection.svelte';
	import SiteHeader from '$lib/ui/SiteHeader.svelte';

	/**
	 * The Big three page (mockups/big-three.html, variant A): a birth form, then Sun, Moon and rising in the Western
	 * and the Vedic zodiac side by side, with the double zodiac beside them. A big three link (#…) opens finished,
	 * as someone else's.
	 */
	const msg = $derived(i18n.m);
	const blankForm = (): BirthFormValue => ({ date: '', time: '12:00', place: null, settings: { ...DEFAULT_SETTINGS } });
	let form = $state<BirthFormValue>(blankForm());
	let result = $state.raw<{ bigThree: BigThree; meta: ExportMeta; share: ShareState } | null>(null);
	/** Someone else's big three, opened from a link. */
	let shared = $state(false);
	let engineError = $state('');
	/** The wheel's build: ms since the result appeared, Infinity when complete. */
	let t = $state(Infinity);
	let raf = 0;
	let reduced = false;
	/** The latest link lookup or cast: an older one finishing late leaves the page alone. */
	let seq = 0;
	let panelEl = $state<HTMLElement | null>(null);

	onMount(() => {
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		// Loaded now, so the first cast doesn't wait for it.
		initEphemeris().catch(() => {});
		if (location.hash) void openLink();
		else {
			// The form typed before a language switch comes back here (and isn't left for another page to find).
			try {
				const draft = takeDraft(sessionStorage);
				if (draft) form = draft;
			} catch {}
		}
		const onHash = () => {
			if (parseShort(location.hash)) void openLink();
		};
		window.addEventListener('hashchange', onHash);
		return () => {
			seq++;
			cancelAnimationFrame(raf);
			window.removeEventListener('hashchange', onHash);
		};
	});

	// A language switch takes along what is on screen: the big three's link, or the form being filled in.
	$effect(() => {
		onScreen.mode = result ? 'chart' : 'form';
		onScreen.fragment = result ? shareFragment(result.share) : null;
		onScreen.form = form;
		onScreen.home = null;
	});

	/**
	 * The big three in the address, shown finished: as someone else's, or as the visitor's own when it came along on a
	 * language switch (marked by the switcher).
	 */
	async function openLink() {
		const link = parseShort(location.hash);
		if (!link) {
			engineError = msg.errors.linkPlace;
			return;
		}
		const own = takeOwnLink();
		const id = ++seq;
		const place = await resolveSharedPlace(link.place, i18n.locale);
		if (id !== seq) return;
		if (!place) {
			engineError = msg.errors.linkPlace;
			return;
		}
		form = { date: link.date, time: link.time, place, offsetOverrideMinutes: link.offsetMinutes, settings: { ...DEFAULT_SETTINGS, node: link.settings.node } };
		if (!own) track('open_shared', { mode: 'big-three' });
		await cast({ fromLink: !own, still: true });
	}

	/** `fromLink`: someone else's big three from the address. `still`: shown finished, without the wheel's build. */
	async function cast(opts: { fromLink?: boolean; still?: boolean } = {}) {
		const fromLink = !!opts.fromLink;
		const id = ++seq;
		try {
			await initEphemeris();
		} catch {
			if (id === seq) engineError = msg.errors.engine;
			return;
		}
		if (id !== seq) return;
		const r = castBigThree(form);
		if (r.kind === 'incomplete') return;
		if (r.kind !== 'ok') {
			engineError = r.kind === 'timeZone' ? msg.errors.timeZone : msg.errors.calculation;
			return;
		}
		engineError = '';
		shared = fromLink;
		// The visitor's own big three leaves no link in the address, so a reload doesn't bring it back as shared.
		if (!shared && location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		result = { bigThree: r.bigThree, meta: r.meta, share: r.share };
		if (!opts.still) track('big_three', { moved: String(summarize(r.bigThree).moved.length) });
		// Phones: the result replaces the form at the top of the page.
		if (isPhoneLayout() && !opts.still) panelEl?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
		cancelAnimationFrame(raf);
		if (reduced || opts.still) {
			t = Infinity;
			return;
		}
		const total = bigWheelTotal(r.bigThree.points.length);
		// Without a birth time the wheel doesn't turn: the lines start at once instead of after the turn.
		const start = performance.now() - (r.bigThree.timeKnown ? 0 : BIG_WHEEL_MS.lineStart);
		const step = (now: number) => {
			t = now - start;
			if (t < total) raf = requestAnimationFrame(step);
			else t = Infinity;
		};
		t = 0;
		raf = requestAnimationFrame(step);
	}

	/** Try another birth, or make your own after someone else's: back to an empty form. */
	function again() {
		seq++;
		cancelAnimationFrame(raf);
		result = null;
		shared = false;
		engineError = '';
		form = blankForm();
		t = Infinity;
		if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		if (isPhoneLayout()) panelEl?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
	}
</script>

<SiteHeader page="big-three" />

<section class="hero" class:result={!!result}>
	<div class="stage">
		<DoubleZodiac bigThree={result?.bigThree ?? null} {t} />
	</div>
	<div class="panel" bind:this={panelEl}>
		{#if engineError}<p class="err">{engineError}</p>{/if}
		{#if result}
			<BigThreeResult bigThree={result.bigThree} meta={result.meta} share={result.share} {shared} onagain={again} />
		{:else}
			<p class="eyebrow">{msg.bigThree.eyebrow}</p>
			<h1>{msg.bigThree.titleBefore}<br /><i>{msg.bigThree.titleAccent}</i></h1>
			<p class="lede">{msg.bigThree.lede}</p>
			<BirthForm bind:value={form} oncast={() => cast()} settingsMode="none" submitLabel={msg.bigThree.submit} />
		{/if}
	</div>
</section>

<LearnSection label={msg.faq.title} intro={msg.faq.intro.bigThree} items={msg.faq.bigThree} />

<Footer />

<style>
	.hero { flex: 1 0 auto; display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(22rem, 1fr); gap: clamp(1.75rem, 3vw, 3.5rem); align-items: center; width: 100%; max-width: 100rem; min-height: calc(100svh - 4rem); margin: 0 auto; padding: 0.5rem 1.75rem 1.125rem; }
	.hero.result { align-items: start; }
	.stage { position: relative; display: flex; flex-direction: column; align-items: center; padding: 0.5rem; border-radius: 0.75rem; background: radial-gradient(circle closest-side, var(--glow), transparent 94%); }
	.panel {
		position: relative;
		scroll-margin-top: 1rem;
		/* No backdrop-filter: in Chrome it let the fixed sky canvas show through the plate (as on the Vedic page). */
		background: linear-gradient(160deg, color-mix(in srgb, var(--bg) 96%, transparent), color-mix(in srgb, var(--bg2) 94%, transparent));
		border: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
		border-radius: 1.125rem;
		box-shadow: 0 1.875rem 5.625rem -1.875rem color-mix(in srgb, var(--bg) 95%, transparent);
		padding: 1.875rem 1.875rem 1.625rem;
	}
	.eyebrow { font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--metal); margin: 0 0 0.75rem; }
	h1 { font: 400 clamp(2.375rem, 4.6vw, 3.625rem)/1.02 var(--serif); margin: 0 0 0.875rem; letter-spacing: -0.01em; }
	h1 i { color: var(--metal); }
	.lede { color: var(--dim); margin: 0 0 1.375rem; max-width: 36ch; }
	.err { color: var(--hard); font-size: 0.8125rem; }
	/* Phones: the panel first (the form, then the result), the wheel under it. */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.hero { grid-template-columns: 1fr; padding: 0.375rem 1rem 0.875rem; gap: 1.5rem; min-height: 0; flex: none; }
		.panel { order: 1; padding: 1.375rem 1.125rem 1.25rem; }
		.stage { order: 2; }
	}
</style>
