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
	import ResultActions from '$lib/result/ResultActions.svelte';
	import type { Topic } from '$lib/export/aiText';
	import WheelSparks from '$lib/wheel/WheelSparks.svelte';
	import { decodeShare, type ShareState } from '$lib/share/link';
	import { parseShort, type ShortPlace } from '$lib/share/short';
	import { loadPlaces } from '$lib/places/search';
	import type { Place } from '$lib/form/types';
	import CastStrip from '$lib/table/CastStrip.svelte';
	import ChartTable from '$lib/table/ChartTable.svelte';
	import { isAllowedBirthDate, todayIso } from '$lib/time/dates';
	import { resolveBirthTime } from '$lib/time/resolve';
	import Footer from '$lib/ui/Footer.svelte';
	import ThemeToggle from '$lib/ui/ThemeToggle.svelte';
	import LanguageSwitcher from '$lib/ui/LanguageSwitcher.svelte';
	import { tableClock, totalDuration } from '$lib/wheel/timeline';
	import Wheel from '$lib/wheel/Wheel.svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { countryName } from '$lib/places/countryName';
	import { onScreen } from '$lib/share/current.svelte';
	import { shareFragment } from '$lib/share/short';
	import { takeDraft } from '$lib/form/draft';

	const msg = $derived(i18n.m);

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
	/** A chart opened from a share link is shown complete at once: no build animation for the wheel or table. */
	let instant = $state(false);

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
		if (!chart || reduced || instant) {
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
		initEphemeris().catch(() => (engineError = msg.errors.engine));
		if (location.hash) openShared();
		else {
			// The form typed before switching language comes back here.
			try {
				const draft = takeDraft(sessionStorage);
				if (draft) form = draft;
			} catch {}
		}
		window.addEventListener('hashchange', openShared);
		return () => {
			cancelAnimationFrame(raf);
			cancelAnimationFrame(tableRaf);
			window.removeEventListener('hashchange', openShared);
		};
	});

	async function openShared() {
		const short = parseShort(location.hash);
		if (short) {
			const place = await resolveSharedPlace(short.place);
			if (!place) {
				engineError = msg.errors.linkPlace;
				return;
			}
			form = { date: short.date, time: short.time, settings: short.settings, offsetOverrideMinutes: short.offsetMinutes, place };
			track('open_shared');
			cast({ instant: true });
			return;
		}
		// Older long links (base64 JSON) keep working.
		const shared = decodeShare(location.hash);
		if (!shared) return;
		form = {
			date: shared.date, time: shared.time, settings: shared.settings,
			offsetOverrideMinutes: shared.offsetSet ? shared.offsetMinutes : undefined,
			place: { id: shared.placeId, label: shared.placeLabel, lat: shared.lat, lon: shared.lon, tz: shared.tz }
		};
		track('open_shared');
		cast({ instant: true });
	}

	async function resolveSharedPlace(p: ShortPlace): Promise<Place | null> {
		if (p.kind === 'coords') return { id: null, label: `${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`, lat: p.lat, lon: p.lon, tz: p.tz };
		try {
			const index = await loadPlaces(p.slug);
			const row = index.rows.find((r) => r.id === p.id);
			if (!row) return null;
			const label = [row.name, row.admin1, countryName(row.country, LOCALE_INFO[i18n.locale].intl, index.countries[row.country] ?? row.country)].filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
			return { id: row.id, label, lat: row.lat, lon: row.lon, tz: row.tz };
		} catch {
			return null;
		}
	}

	async function cast(opts: { instant?: boolean } = {}) {
		const p = form.place;
		if (!p || !isAllowedBirthDate(form.date, todayIso())) return;
		let r: ReturnType<typeof resolveBirthTime>;
		try {
			r = resolveBirthTime({
				date: form.date, time: form.time, tz: p.tz, lon: p.lon,
				offsetOverrideMinutes: form.offsetOverrideMinutes, overlap: form.overlap
			});
		} catch {
			engineError = msg.errors.timeZone;
			return;
		}
		if (r.status !== 'ok') return;
		engineError = '';
		try {
			await initEphemeris();
		} catch {
			engineError = msg.errors.engine;
			return;
		}
		cancelAnimationFrame(raf);
		cancelAnimationFrame(tableRaf);
		chart = null;
		showResult = false;
		pins = null;
		mismatch = false;
		tableSeen = false;
		instant = !!opts.instant;
		// A chart cast from the form is the visitor's own: the address must stop pointing at a shared one,
		// or a reload would bring that back.
		if (!instant && location.hash) history.replaceState(null, '', location.pathname + location.search);
		tableT = instant ? Infinity : 0;
		await tick();

		const settings = { ...form.settings };
		try {
			chart = buildChart({ jdUT: r.jdUT, lat: p.lat, lon: p.lon, timeKnown: r.timeKnown, settings });
		} catch {
			engineError = msg.errors.calculation;
			return;
		}
		meta = { date: form.date, time: r.timeKnown ? form.time : null, offsetSeconds: r.offsetSeconds, tz: p.tz, placeLabel: p.label, lat: p.lat, lon: p.lon };
		share = {
			v: 1, date: form.date, time: r.timeKnown ? form.time : null, offsetMinutes: r.offsetMinutes,
			offsetSet: form.offsetOverrideMinutes !== undefined, tz: p.tz,
			placeId: p.id, placeLabel: p.label, lat: p.lat, lon: p.lon, settings
		};
		// The result shows at once, while the wheel is still drawing, so sharing never waits on the animation.
		showResult = true;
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

		// Phones: back to the very top, not to the wheel's edge. On an iPhone the page runs under the status bar,
		// so a wheel scrolled flush to the top was clipped by the notch; the header above it keeps that room.
		if (window.innerWidth <= 860 && !instant) window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
		const total = totalDuration(chart.points.length, chart.aspects.length);
		if (reduced || instant) {
			finish();
			return;
		}
		const start = performance.now();
		const step = (now: number) => {
			t = now - start;
			if (t < total) raf = requestAnimationFrame(step);
			else finish();
		};
		t = 0;
		raf = requestAnimationFrame(step);
	}

	// Tell the language switcher what to take along: the chart on screen, or the form being filled in.
	$effect(() => {
		onScreen.mode = showResult && chart ? 'chart' : 'form';
		onScreen.fragment = showResult && share ? shareFragment(share) : null;
		onScreen.form = form;
	});

	function finish() {
		cancelAnimationFrame(raf);
		t = Infinity;
		showResult = true;
	}

	// On wide screens the wheel and the panel are centred in one row. A drawer opening in the panel
	// would grow that row and re-centre both, so the panel's top would rise and the wheel would slide.
	// While a drawer is open both are pinned where they are, and the row can only grow downwards.
	/** The reading focus, shared by the actions in the panel and the copy under the chart data. */
	let topic = $state<Topic>('personality');
	let panelEl = $state<HTMLElement | null>(null);
	let pins = $state<{ stage: number; panel: number } | null>(null);
	// Measured against the row itself, not the window: moving an element to the top for the measurement
	// lets the browser's scroll anchoring shift the page under it, and a window-relative measure then read
	// 0 whenever the page was scrolled a little, so the wheel jumped up when Share opened.
	function topOffset(el: HTMLElement) {
		const row = el.parentElement!;
		const top = () => el.getBoundingClientRect().top - row.getBoundingClientRect().top;
		const before = top();
		el.style.alignSelf = 'start';
		el.style.marginTop = '0px';
		const offset = before - top();
		el.style.alignSelf = '';
		el.style.marginTop = '';
		return offset;
	}
	function pinPanel(open: boolean) {
		if (!open || !panelEl || !stage) {
			pins = null;
			return;
		}
		if (!pins) pins = { stage: topOffset(stage), panel: topOffset(panelEl) };
	}

	function edit() {
		pins = null;
		showResult = false;
	}

	/** From a shared chart to a blank form for the visitor's own. */
	function startOwn() {
		cancelAnimationFrame(raf);
		cancelAnimationFrame(tableRaf);
		if (location.hash) history.replaceState(null, '', location.pathname + location.search);
		form = { date: '', time: '12:00', place: null, settings: { ...DEFAULT_SETTINGS } };
		chart = null;
		meta = null;
		share = null;
		instant = false;
		pins = null;
		showResult = false;
		track('start_own');
		window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
	}
</script>

<header class="top">
	<div class="word"><b>Natal</b><span>.</span></div>
	<div class="right"><span class="tag">{msg.header.tagline}</span><LanguageSwitcher /><ThemeToggle /></div>
</header>

<section class="hero">
	<div class="stage" bind:this={stage} style:align-self={pins && 'start'} style:margin-top={pins && `${pins.stage}px`}>
		<div class="wheel-box">
			<Wheel {chart} {t} onskip={finish} />
			<WheelSparks quiet={!!chart && t !== Infinity} />
		</div>
		{#if chart}<CastStrip {chart} {t} />{/if}
	</div>
	<div class="panel" bind:this={panelEl} style:align-self={pins && 'start'} style:margin-top={pins && `${pins.panel}px`}>
		{#if engineError}<p class="err">{engineError}</p>{/if}
		{#if showResult && chart && meta && share}
			<ResultPanel {chart} {meta} {share} {mismatch} bind:topic still={instant} shared={instant} onedit={edit} onnew={startOwn} onexpand={pinPanel} onsettle={finish} />
		{:else}
			<!-- Chinese and Japanese put no space between words. -->
			<h1>{msg.hero.titleBefore}<br /><i>{msg.hero.titleAccent}</i>{i18n.locale === 'zh' || i18n.locale === 'ja' ? '' : ' '}{msg.hero.titleAfter}</h1>
			<p class="lede">{msg.hero.lede}</p>
			<BirthForm bind:value={form} oncast={cast} />
		{/if}
	</div>
</section>

{#if chart}
	<section class="data" bind:this={dataEl}>
		<div class="sec">
			<h2>{msg.headings.chartData}</h2>
			<span>{tableT === Infinity ? msg.table.counts(chart.points.length, chart.aspects.length) : msg.table.calculating}</span>
		</div>
		<ChartTable {chart} t={tableT} />
		<p class="hint">{msg.table.hint}</p>
		{#if showResult && meta && share}
			<!-- The same actions again, so someone who has read down to here can ask, download or share without
			     scrolling back up. -->
			<div class="next">
				<div class="next-in"><ResultActions {chart} {meta} {share} bind:topic place="bottom" onsettle={finish} /></div>
			</div>
		{/if}
	</section>
{/if}

<Footer />

{#if chart && !tableSeen}
	<button class="to-table" onclick={goToTable} aria-label={msg.headings.toTable}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
		<span class="label">{msg.headings.chartData}</span>
	</button>
{/if}

<style>
	.top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; width: 100%; max-width: 100rem; margin: 0 auto; padding: 1.375rem 1.75rem 0; }
	.word { font: italic 400 1.625rem/1 var(--serif); }
	.word b { font-style: normal; font-weight: 500; color: var(--metal); }
	.right { display: flex; align-items: center; gap: 1rem; }
	.tag { font-size: 0.75rem; color: var(--dim); letter-spacing: 0.02em; }
	/* The first screen fills the window: wheel and panel centred, the footer (or the table) below. */
	.hero { flex: 1 0 auto; display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(20rem, 1fr); gap: clamp(1.75rem, 3vw, 3.5rem); align-items: center; width: 100%; max-width: 100rem; min-height: calc(100svh - 4rem); margin: 0 auto; padding: 0.5rem 1.75rem 1.125rem; }
	:global(body:not(:has(.data))) .hero { min-height: 0; }
	.stage { position: relative; display: flex; flex-direction: column; align-items: center; }
	.stage :global(svg) { position: relative; max-width: min(80svh, 56.25rem); }
	.wheel-box { position: relative; width: 100%; max-width: min(80svh, 56.25rem); }
	h1 { font: 400 clamp(2.375rem, 4.6vw, 3.625rem)/1.02 var(--serif); margin: 0 0 0.875rem; letter-spacing: -0.01em; }
	h1 i { color: var(--metal); }
	.lede { color: var(--dim); margin: 0 0 1.375rem; max-width: 36ch; }
	.err { color: var(--hard); font-size: 0.8125rem; }
	/* Plates keep the foreground in front of the moving sky: planets pass behind them. */
	.panel, .data {
		position: relative;
		/* No backdrop-filter: in Chrome it let the fixed sky canvas show through the plate. */
		background: linear-gradient(160deg, color-mix(in srgb, var(--bg) 96%, transparent), color-mix(in srgb, var(--bg2) 94%, transparent));
		border: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
		border-radius: 1.125rem;
		box-shadow: 0 1.875rem 5.625rem -1.875rem color-mix(in srgb, var(--bg) 95%, transparent);
	}
	.panel { padding: 1.875rem 1.875rem 1.625rem; }
	.data { width: 100%; max-width: 96.5rem; margin: 0.5rem auto 3rem; padding: 1.125rem 1.75rem 1.75rem; animation: rise 0.6s ease both; }
	/* Under the chart data: a hairline, then the actions in the panel's width. */
	.next { margin-top: 1.75rem; padding-top: 1.5rem; border-top: 1px solid var(--line); }
	.next-in { max-width: 26rem; }
	@keyframes rise { from { opacity: 0; transform: translateY(0.875rem); } to { opacity: 1; transform: none; } }
	.sec { display: flex; justify-content: space-between; align-items: baseline; border-top: 1px solid var(--line); padding-top: 0.75rem; margin-bottom: 0.875rem; gap: 0.75rem; flex-wrap: wrap; }
	.sec h2 { font: 400 1.625rem/1 var(--serif); margin: 0; }
	.sec span { font: 400 0.75rem var(--mono); color: var(--dim); }
	.hint { font-size: 0.75rem; color: var(--faint); margin: 0.75rem 0 0; }
	.to-table { position: fixed; left: 50%; bottom: 1.375rem; z-index: 30; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 0.375rem; background: none; border: 0; padding: 0; color: var(--metal); animation: arrive 0.6s ease both; }
	.to-table:hover { transform: translateX(-50%) translateY(-2px); }
	/* The circle itself pulses: a soft glow that breathes with it, so nothing drifts apart. */
	.to-table svg { width: 3rem; height: 3rem; padding: 0.75rem; border-radius: 50%; border: 1px solid var(--metal); background: color-mix(in srgb, var(--bg) 88%, transparent); animation: pulse 1.8s ease-in-out infinite; }
	.to-table .label { font: 500 0.6875rem var(--mono); letter-spacing: 0.08em; text-transform: uppercase; color: var(--dim); }
	@keyframes pulse {
		0%, 100% { transform: translateY(0) scale(1); box-shadow: 0 0 0 0 color-mix(in srgb, var(--metal) 0%, transparent); }
		50% { transform: translateY(0.1875rem) scale(1.06); box-shadow: 0 0 1.125rem 0.125rem color-mix(in srgb, var(--metal) 45%, transparent); }
	}
	@keyframes arrive { from { opacity: 0; } to { opacity: 1; } }
	@media (max-width: 53.75em) {
		.hero { grid-template-columns: 1fr; padding: 0.375rem 1rem 0.875rem; gap: 0.75rem; min-height: 0; flex: none; }
		.top { padding: 1rem 1rem 0; }
		.tag { display: none; }
		.panel { padding: 1.375rem 1.125rem 1.25rem; }
		.data { width: auto; margin: 0.25rem 0.5rem 2.25rem; padding: 0.875rem 0.75rem 1.25rem; }
	}
	/* Phones: iOS Safari draws the page up under the status bar, so the language and theme buttons sat
	   under the Dynamic Island. A little more room on top keeps them clear of it. */
	@media (max-width: 53.75em) and (pointer: coarse) {
		.top { padding-top: 2.5rem; }
	}
</style>
