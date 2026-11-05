<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { buildChart } from '$lib/astro/chart';
	import { initEphemeris } from '$lib/astro/ephemeris';
	import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
	import { track } from '$lib/analytics';
	import type { ExportMeta } from '$lib/export/aiText';
	import BirthForm from '$lib/form/BirthForm.svelte';
	import type { BirthFormValue } from '$lib/form/types';
	import ResultPanel from '$lib/result/ResultPanel.svelte';
	import { decodeShare, type ShareState } from '$lib/share/link';
	import CastStrip from '$lib/table/CastStrip.svelte';
	import ChartTable from '$lib/table/ChartTable.svelte';
	import { isAllowedBirthDate, todayIso } from '$lib/time/dates';
	import { resolveBirthTime } from '$lib/time/resolve';
	import Footer from '$lib/ui/Footer.svelte';
	import ThemeToggle from '$lib/ui/ThemeToggle.svelte';
	import { tableClock, totalDuration } from '$lib/wheel/timeline';
	import Wheel from '$lib/wheel/Wheel.svelte';

	let form = $state<BirthFormValue>({ date: '', time: '12:00', place: null, settings: { ...DEFAULT_SETTINGS } });
	let chart = $state<Chart | null>(null);
	let meta = $state<ExportMeta | null>(null);
	let share = $state<ShareState | null>(null);
	let t = $state(0);
	let showResult = $state(false);
	let mismatch = $state(false);
	let engineError = $state('');
	let raf = 0;
	let casts = 0;
	let reduced = false;
	let stage: HTMLElement;
	// The table runs on its own clock, started when it scrolls into view, so its build is never missed.
	let dataEl = $state<HTMLElement | null>(null);
	let tableT = $state(0);
	let tableSeen = $state(false);
	let tableRaf = 0;

	$effect(() => {
		if (!dataEl || !chart || tableSeen) return;
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					tableSeen = true;
					startTable();
				}
			},
			{ rootMargin: '0px 0px -25% 0px' }
		);
		io.observe(dataEl);
		return () => io.disconnect();
	});

	function startTable() {
		cancelAnimationFrame(tableRaf);
		if (!chart || reduced) {
			tableT = Infinity;
			return;
		}
		const total = totalDuration(chart.points.length, chart.aspects.length);
		const start = performance.now();
		const step = (now: number) => {
			tableT = tableClock(now - start);
			if (tableT < total) tableRaf = requestAnimationFrame(step);
			else tableT = Infinity;
		};
		tableRaf = requestAnimationFrame(step);
	}

	function goToTable() {
		dataEl?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
	}

	onMount(() => {
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		initEphemeris().catch(() => (engineError = "The calculation engine didn't load. Please reload the page."));
		openShared();
		window.addEventListener('hashchange', openShared);
		return () => {
			cancelAnimationFrame(raf);
			cancelAnimationFrame(tableRaf);
			window.removeEventListener('hashchange', openShared);
		};
	});

	function openShared() {
		const shared = decodeShare(location.hash);
		if (!shared) return;
		form = {
			date: shared.date, time: shared.time, settings: shared.settings,
			offsetOverrideMinutes: shared.offsetSet ? shared.offsetMinutes : undefined,
			place: { id: shared.placeId, label: shared.placeLabel, lat: shared.lat, lon: shared.lon, tz: shared.tz }
		};
		track('open_shared');
		cast();
	}

	async function cast() {
		const p = form.place;
		if (!p || !isAllowedBirthDate(form.date, todayIso())) return;
		let r: ReturnType<typeof resolveBirthTime>;
		try {
			r = resolveBirthTime({
				date: form.date, time: form.time, tz: p.tz, lon: p.lon,
				offsetOverrideMinutes: form.offsetOverrideMinutes, overlap: form.overlap
			});
		} catch {
			engineError = "We couldn't work out the time zone for this place. Try entering the UTC offset by hand.";
			return;
		}
		if (r.status !== 'ok') return;
		engineError = '';
		try {
			await initEphemeris();
		} catch {
			engineError = "The calculation engine didn't load. Please reload the page.";
			return;
		}
		cancelAnimationFrame(raf);
		cancelAnimationFrame(tableRaf);
		chart = null;
		showResult = false;
		mismatch = false;
		tableSeen = false;
		tableT = 0;
		await tick();

		const settings = { ...form.settings };
		try {
			chart = buildChart({ jdUT: r.jdUT, lat: p.lat, lon: p.lon, timeKnown: r.timeKnown, settings });
		} catch {
			engineError = 'Something went wrong while calculating this chart. Please try again.';
			return;
		}
		meta = { date: form.date, time: r.timeKnown ? form.time : null, offsetSeconds: r.offsetSeconds, tz: p.tz, placeLabel: p.label, lat: p.lat, lon: p.lon };
		share = {
			v: 1, date: form.date, time: r.timeKnown ? form.time : null, offsetMinutes: r.offsetMinutes,
			offsetSet: form.offsetOverrideMinutes !== undefined, tz: p.tz,
			placeId: p.id, placeLabel: p.label, lat: p.lat, lon: p.lon, settings
		};
		const castId = ++casts;
		track('cast', { zodiac: settings.zodiac, houseSystem: settings.houseSystem });

		import('$lib/astro/crosscheck')
			.then(({ crossCheck }) => {
				if (castId === casts && !crossCheck(r.jdUT).ok) {
					mismatch = true;
					track('calc_mismatch');
				}
			})
			.catch(() => {});

		if (window.innerWidth <= 860) stage?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
		const total = totalDuration(chart.points.length, chart.aspects.length);
		if (reduced) {
			finish();
			return;
		}
		const start = performance.now();
		const step = (now: number) => {
			t = now - start;
			if (t >= total - 250) showResult = true;
			if (t < total) raf = requestAnimationFrame(step);
			else finish();
		};
		t = 0;
		raf = requestAnimationFrame(step);
	}

	function finish() {
		cancelAnimationFrame(raf);
		t = Infinity;
		showResult = true;
	}

	function edit() {
		showResult = false;
	}
</script>

<svelte:head>
	<title>Natal: your exact birth chart, free and made for AI</title>
</svelte:head>

<header class="top">
	<div class="word"><b>Natal</b><span>.</span></div>
	<div class="right"><span class="tag">Free. No signup. Open source.</span><ThemeToggle /></div>
</header>

<section class="hero">
	<div class="stage" bind:this={stage}>
		<Wheel {chart} {t} onskip={finish} />
		{#if chart}<CastStrip {chart} {t} />{/if}
	</div>
	<div class="panel">
		{#if engineError}<p class="err">{engineError}</p>{/if}
		{#if showResult && chart && meta && share}
			<ResultPanel {chart} {meta} {share} {mismatch} onedit={edit} />
		{:else}
			<h1>The sky,<br /><i>the moment</i> you arrived.</h1>
			<p class="lede">Your exact chart, ready to read here or to hand to your own AI.</p>
			<BirthForm bind:value={form} oncast={cast} />
		{/if}
	</div>
</section>

{#if chart}
	<section class="data" bind:this={dataEl}>
		<div class="sec">
			<h2>Chart data</h2>
			<span>{tableT === Infinity ? `${chart.points.length} points · ${chart.aspects.length} aspects` : 'calculating…'}</span>
		</div>
		<ChartTable {chart} t={tableT} />
		<p class="hint">Tap a planet's name for a short meaning.</p>
	</section>
{/if}

<Footer />

{#if chart && !tableSeen}
	<button class="to-table" onclick={goToTable} aria-label="Scroll to the chart data table">
		<span class="ring" aria-hidden="true"></span>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
		<span class="label">Chart data</span>
	</button>
{/if}

<style>
	.top { display: flex; align-items: center; justify-content: space-between; gap: 16px; max-width: 1240px; margin: 0 auto; padding: 22px 28px 0; }
	.word { font: italic 400 26px/1 'Cormorant Garamond', serif; }
	.word b { font-style: normal; font-weight: 500; color: var(--metal); }
	.right { display: flex; align-items: center; gap: 16px; }
	.tag { font-size: 12px; color: var(--dim); letter-spacing: 0.02em; }
	.hero { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(300px, 1fr); gap: 28px; align-items: center; max-width: 1240px; margin: 0 auto; padding: 8px 28px 18px; }
	.stage { position: relative; display: flex; flex-direction: column; align-items: center; scroll-margin-top: 8px; }
	.stage :global(svg) { position: relative; max-width: min(76vh, 720px); }
	h1 { font: 400 clamp(38px, 4.6vw, 58px)/1.02 'Cormorant Garamond', serif; margin: 0 0 14px; letter-spacing: -0.01em; }
	h1 i { color: var(--metal); }
	.lede { color: var(--dim); margin: 0 0 22px; max-width: 36ch; }
	.err { color: var(--hard); font-size: 13px; }
	/* Plates keep the foreground in front of the moving sky: planets pass behind them. */
	.panel, .data {
		position: relative;
		/* No backdrop-filter: in Chrome it let the fixed sky canvas show through the plate. */
		background: linear-gradient(160deg, color-mix(in srgb, var(--bg) 96%, transparent), color-mix(in srgb, var(--bg2) 94%, transparent));
		border: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
		border-radius: 18px;
		box-shadow: 0 30px 90px -30px color-mix(in srgb, var(--bg) 95%, transparent);
	}
	.panel { padding: 30px 30px 26px; }
	.data { max-width: 1184px; margin: 8px auto 48px; padding: 18px 28px 28px; animation: rise 0.6s ease both; }
	@keyframes rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
	.sec { display: flex; justify-content: space-between; align-items: baseline; border-top: 1px solid var(--line); padding-top: 12px; margin-bottom: 14px; gap: 12px; flex-wrap: wrap; }
	.sec h2 { font: 400 26px/1 'Cormorant Garamond', serif; margin: 0; }
	.sec span { font: 400 12px 'IBM Plex Mono', monospace; color: var(--dim); }
	.hint { font-size: 12px; color: var(--faint); margin: 12px 0 0; }
	.to-table { position: fixed; left: 50%; bottom: 22px; z-index: 30; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 6px; background: none; border: 0; padding: 0; color: var(--metal); animation: arrive 0.6s ease both; }
	.to-table:hover { transform: translateX(-50%) translateY(-2px); }
	.to-table svg { position: relative; width: 48px; height: 48px; padding: 12px; border-radius: 50%; border: 1px solid var(--metal); background: color-mix(in srgb, var(--bg) 88%, transparent); animation: bob 1.6s ease-in-out infinite; }
	.to-table .ring { position: absolute; top: 0; width: 48px; height: 48px; border-radius: 50%; border: 1px solid var(--metal); animation: pulse 1.6s ease-out infinite; }
	.to-table .label { font: 500 11px 'IBM Plex Mono', monospace; letter-spacing: 0.08em; text-transform: uppercase; color: var(--dim); }
	@keyframes pulse { from { transform: scale(1); opacity: 0.7; } to { transform: scale(1.9); opacity: 0; } }
	@keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(4px); } }
	@keyframes arrive { from { opacity: 0; } to { opacity: 1; } }
	@media (max-width: 860px) {
		.hero { grid-template-columns: 1fr; padding: 6px 16px 14px; gap: 12px; }
		.top { padding: 16px 16px 0; }
		.tag { display: none; }
		.panel { padding: 22px 18px 20px; }
		.data { margin: 4px 8px 36px; padding: 14px 12px 20px; }
	}
</style>
