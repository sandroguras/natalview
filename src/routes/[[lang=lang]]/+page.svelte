<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { fade } from 'svelte/transition';
	import { cubicInOut } from 'svelte/easing';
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
	import { pairFragment, parsePair, parseShort, shareFragment, type PairLink, type ShortLink, type ShortPlace } from '$lib/share/short';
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
	import { takeDraft } from '$lib/form/draft';
	import { castForm } from '$lib/form/castForm';
	import { findCrossAspects, type CrossAspect } from '$lib/astro/synastry';
	import { pairLabels, type PairTopic } from '$lib/content/pair';
	import { nextView, pairCastProps, pairStartProps, type View, type ViewEvent } from '$lib/share/pairState';
	import AddPairButton from '$lib/result/AddPairButton.svelte';
	import PairActions from '$lib/result/PairActions.svelte';
	import PairPanel from '$lib/result/PairPanel.svelte';
	import CrossTable from '$lib/table/CrossTable.svelte';
	import PairColumns from '$lib/table/PairColumns.svelte';
	import PairGrid from '$lib/table/PairGrid.svelte';
	import PairTabs from '$lib/table/PairTabs.svelte';
	import PairSwitch from '$lib/wheel/PairSwitch.svelte';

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
	/** The cross-fade between the two people's wheels; none with reduced motion. */
	let swap = $state({ duration: 320, easing: cubicInOut });
	let stage: HTMLElement;
	// The table runs on its own clock, started when it scrolls into view, so its build is never missed.
	let dataEl = $state<HTMLElement | null>(null);
	let tableT = $state(0);
	let tableSeen = $state(false);
	let tableRaf = 0;
	/** A chart opened from a share link is shown complete at once: no build animation for the wheel or table. */
	let instant = $state(false);

	// Compatibility: the second person's form, then the pair. The first chart stays `chart`, `meta`, `share`.
	const blankForm = (settings = DEFAULT_SETTINGS): BirthFormValue => ({ date: '', time: '12:00', place: null, settings: { ...settings } });
	let view = $state<View>('single');
	let formB = $state<BirthFormValue>(blankForm());
	/** The second person and the aspects between the two charts; only in memory, gone when the pair is left. */
	let pair = $state.raw<{ chart: Chart; meta: ExportMeta; share: ShareState; cross: CrossAspect[]; shared: boolean } | null>(null);
	/** Whose chart the wheel and the chart data table show in pair view. */
	let show = $state<'a' | 'b'>('a');
	let pairTopic = $state<PairTopic>('love');
	/** Spike: ?layout=a|b|c picks one of three layouts for the pair data; anything else keeps the current one. */
	let pairLayout = $state<'a' | 'b' | 'c' | null>(null);
	/** A pair link whose second place could not be found: the first chart opens with this note. */
	let linkNote = $state('');
	/** The second form was opened by "Change second person": B's form as it was, for Cancel to bring the pair back. */
	let changing = $state<BirthFormValue | null>(null);
	const paired = $derived(view === 'pair' && chart && pair ? { a: chart, b: pair.chart, labels: pairLabels(chart, pair.chart, msg) } : null);
	const shown = $derived(paired && show === 'b' ? paired.b : chart);
	/** The pair view always shows finished wheels: switching redraws at once. */
	const wheelT = $derived(paired ? Infinity : t);
	const sunOf = (c: Chart) => c.points.find((p) => p.id === 'sun')!.sign;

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
		const layoutParam = new URLSearchParams(location.search).get('layout');
		if (layoutParam === 'a' || layoutParam === 'b' || layoutParam === 'c') pairLayout = layoutParam;
		if (reduced) swap = { duration: 0, easing: cubicInOut };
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
		const both = parsePair(location.hash);
		if (both) return openSharedPair(both);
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

	/** A pair link: both charts at once; if only the second place can't be found, the first chart with a note. */
	async function openSharedPair(link: PairLink) {
		const [a, b] = await Promise.all([resolveSharedPlace(link.a.place), resolveSharedPlace(link.b.place)]);
		if (!a) {
			engineError = msg.errors.linkPlace;
			return;
		}
		form = formFromLink(link.a, a);
		await cast({ instant: true });
		if (!chart) return;
		if (!b) {
			linkNote = msg.pair.linkPartial;
			track('open_shared');
			return;
		}
		formB = formFromLink(link.b, b);
		castB({ instant: true });
		// B's birth time can fall into a DST gap or overlap; then only A shows, with the note.
		if (view !== 'pair') {
			linkNote = msg.pair.linkPartial;
			track('open_shared');
			return;
		}
		track('open_shared_pair');
	}
	const formFromLink = (l: ShortLink, place: Place): BirthFormValue => ({
		date: l.date, time: l.time, settings: l.settings, offsetOverrideMinutes: l.offsetMinutes, place
	});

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
		leavePair('new-single');
		linkNote = '';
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
		// The pair's own link while it is on screen; with the second form open, the first chart's (the half-filled
		// form is not carried).
		onScreen.fragment = showResult && share ? (paired && pair ? pairFragment(share, pair.share) : shareFragment(share)) : null;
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
		leavePair('edit-a');
		setAddress();
		pins = null;
		showResult = false;
	}

	/** "Compatibility: add a second person" (top or bottom copy), or "Change second person" with the form filled in. */
	function startPair(place: 'top' | 'bottom') {
		if (!chart) return;
		changing = view === 'pair' ? $state.snapshot(formB) : null;
		if (view !== 'pair') formB = blankForm(chart.input.settings);
		// The partial-link note was about the link; now the visitor is adding someone themselves.
		linkNote = '';
		// The wheel stops drawing: the second form takes the panel, and a pair shows finished wheels.
		finish();
		pins = null;
		view = nextView(view, 'add');
		setAddress();
		if (!changing) track('pair_start', pairStartProps(place));
		void tick().then(() => scrollToPanel(place));
	}

	/** On phones the form opens at its top, under the header's room (the notch would cut a flush top). */
	function scrollToPanel(place: 'top' | 'bottom') {
		if (!panelEl) return;
		const behavior = reduced ? 'auto' : 'smooth';
		if (window.innerWidth <= 860) window.scrollTo({ top: panelEl.getBoundingClientRect().top + window.scrollY - 48, behavior });
		else if (place === 'bottom') window.scrollTo({ top: 0, behavior });
	}

	/** "Show compatibility": the second chart with the first one's settings, and the aspects between them. */
	function castB(opts: { instant?: boolean } = {}) {
		if (!chart) return;
		const settings = chart.input.settings;
		const r = castForm(formB, settings);
		if (r.kind === 'incomplete') return;
		if (r.kind !== 'ok') {
			engineError = msg.errors[r.kind];
			return;
		}
		engineError = '';
		linkNote = '';
		changing = null;
		finish();
		pins = null;
		pair = { chart: r.chart, meta: r.meta, share: r.share, cross: findCrossAspects(chart, r.chart), shared: !!opts.instant };
		show = 'a';
		view = nextView(view, 'cast-b');
		setAddress();
		track('pair_cast', pairCastProps(settings));
		// Phones: back to the very top, as after "Cast my chart".
		if (window.innerWidth <= 860 && !opts.instant) window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
	}

	/** Back to one chart: the second person is dropped. */
	function leavePair(event: ViewEvent) {
		changing = null;
		engineError = '';
		if (view === 'single' && !pair) return;
		view = nextView(view, event);
		pair = null;
		show = 'a';
		formB = blankForm();
		pins = null;
	}
	function backToOne(event: 'back' | 'cancel') {
		leavePair(event);
		setAddress();
	}
	/** Cancel on the second form: back to the pair, unchanged, after "Change second person"; else to one chart. */
	function cancelSecond() {
		if (!changing || !pair) return backToOne('cancel');
		formB = changing;
		changing = null;
		engineError = '';
		view = nextView(view, 'cancel-change');
		setAddress();
	}

	/**
	 * The address holds the pair while it is on screen, so a reload or a language switch brings it back.
	 * Otherwise the first chart's link if it came from one, else nothing (the visitor's own chart).
	 */
	function setAddress() {
		if (!share) return;
		const fragment = paired && pair ? pairFragment(share, pair.share) : instant ? shareFragment(share) : '';
		const url = location.pathname + location.search + (fragment ? `#${fragment}` : '');
		if (url !== location.pathname + location.search + location.hash) history.replaceState(null, '', url);
	}

	/** From a shared chart to a blank form for the visitor's own. */
	function startOwn() {
		cancelAnimationFrame(raf);
		cancelAnimationFrame(tableRaf);
		if (location.hash) history.replaceState(null, '', location.pathname + location.search);
		leavePair('make-own');
		linkNote = '';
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
		{#if paired}<PairSwitch labels={paired.labels} signA={sunOf(paired.a)} signB={sunOf(paired.b)} bind:show />{/if}
		<div class="wheel-box">
			<!-- Switching between the two people cross-fades the wheels instead of swapping them in one frame.
			     A single chart keeps one layer (key 'a'), so casting is unchanged. -->
			{#key paired ? show : 'a'}
				<div class="wheel-layer" in:fade={swap} out:fade={swap}>
					<Wheel chart={shown} t={wheelT} onskip={finish} />
				</div>
			{/key}
			<WheelSparks quiet={!!chart && t !== Infinity} />
		</div>
		{#if shown}<CastStrip chart={shown} t={wheelT} />{/if}
	</div>
	<div class="panel" bind:this={panelEl} style:align-self={pins && 'start'} style:margin-top={pins && `${pins.panel}px`}>
		{#if engineError}<p class="err">{engineError}</p>{/if}
		{#if linkNote}<p class="link-note">{linkNote}</p>{/if}
		{#if showResult && chart && meta && share}
			{#if view === 'second'}
				<BirthForm bind:value={formB} oncast={() => castB()} second={{ settings: chart.input.settings, oncancel: cancelSecond }} />
			{:else if paired && pair}
				<PairPanel
					chartA={paired.a} chartB={paired.b} metaA={meta} metaB={pair.meta} shareA={share} shareB={pair.share}
					cross={pair.cross} labels={paired.labels} bind:topic={pairTopic} shared={pair.shared}
					onchange={() => startPair('top')} onback={() => backToOne('back')} onnew={startOwn} onexpand={pinPanel}
				/>
			{:else}
				<ResultPanel {chart} {meta} {share} {mismatch} bind:topic still={instant} shared={instant} onedit={edit} onnew={startOwn} onexpand={pinPanel} onsettle={finish} onpair={() => startPair('top')} />
			{/if}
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
		{#if paired && pair && shown && meta && share}
			{#if pairLayout === 'a'}
				<PairTabs a={paired.a} b={paired.b} labels={paired.labels} cross={pair.cross} signA={sunOf(paired.a)} signB={sunOf(paired.b)} bind:show />
			{:else if pairLayout === 'b'}
				<PairColumns a={paired.a} b={paired.b} labels={paired.labels} cross={pair.cross} signA={sunOf(paired.a)} signB={sunOf(paired.b)} bind:show />
			{:else if pairLayout === 'c'}
				<PairGrid a={paired.a} b={paired.b} labels={paired.labels} cross={pair.cross} signA={sunOf(paired.a)} signB={sunOf(paired.b)} bind:show />
			{:else}
				<!-- Pair view: the aspects between the charts first, then the chart data of whoever the switch shows. -->
				<div class="sec">
					<h2>{msg.pair.crossTitle}</h2>
					<span>{msg.pair.crossCount(pair.cross.length)}</span>
				</div>
				<CrossTable cross={pair.cross} labels={paired.labels} signA={sunOf(paired.a)} signB={sunOf(paired.b)} />
				<div class="sec second">
					<h2>{msg.pair.chartDataOf(show === 'a' ? paired.labels.a : paired.labels.b)}</h2>
					<span>{msg.table.counts(shown.points.length, shown.aspects.length)}</span>
				</div>
				<ChartTable chart={shown} t={Infinity} />
			{/if}
			<p class="hint">{msg.table.hint}</p>
			<div class="next">
				<div class="next-in">
					<PairActions
						chartA={paired.a} chartB={paired.b} metaA={meta} metaB={pair.meta} shareA={share} shareB={pair.share}
						cross={pair.cross} labels={paired.labels} bind:topic={pairTopic} place="bottom"
					/>
				</div>
			</div>
		{:else}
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
					<div class="next-in">
						<ResultActions {chart} {meta} {share} bind:topic place="bottom" onsettle={finish} />
						{#if view === 'single'}<AddPairButton onclick={() => startPair('bottom')} />{/if}
					</div>
				</div>
			{/if}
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
	.wheel-box { position: relative; display: grid; width: 100%; max-width: min(80svh, 56.25rem); }
	/* Both wheels share one cell while they cross-fade, so the page does not jump. */
	.wheel-layer { grid-area: 1 / 1; min-width: 0; }
	h1 { font: 400 clamp(2.375rem, 4.6vw, 3.625rem)/1.02 var(--serif); margin: 0 0 0.875rem; letter-spacing: -0.01em; }
	h1 i { color: var(--metal); }
	.lede { color: var(--dim); margin: 0 0 1.375rem; max-width: 36ch; }
	.err { color: var(--hard); font-size: 0.8125rem; }
	.link-note { color: var(--metal); font-size: 0.8125rem; margin: 0 0 1rem; }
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
	.sec.second { margin-top: 2.25rem; }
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
