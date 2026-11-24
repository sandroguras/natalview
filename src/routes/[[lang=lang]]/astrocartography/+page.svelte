<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { track } from '$lib/analytics';
	import { BODY_GLYPHS } from '$lib/astro/glyphs';
	import { initEphemeris } from '$lib/astro/ephemeris';
	import { buildLines, MAP_PLANETS, skyAt, type GeoPoint, type MapLine, type MapPlanet } from '$lib/astro/lines';
	import { DEFAULT_SETTINGS, type Zodiac } from '$lib/astro/types';
	import BirthForm from '$lib/form/BirthForm.svelte';
	import { castForm } from '$lib/form/castForm';
	import { saveDraft, takeDraft, takeOwnLink } from '$lib/form/draft';
	import PlaceSearch from '$lib/form/PlaceSearch.svelte';
	import type { BirthFormValue, Place } from '$lib/form/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { pagePath } from '$lib/i18n/locales';
	import { anglesAt, linesNear, type NearLine } from '$lib/map/cityCheck';
	import { lineKey, loadLineTexts, type LineTexts } from '$lib/map/lineTexts';
	import { mapFragment, mapUrl, readMapHash } from '$lib/map/mapLink';
	import WorldMap from '$lib/map/WorldMap.svelte';
	import { resolveSharedPlace } from '$lib/places/sharedPlace';
	import { onScreen } from '$lib/share/current.svelte';
	import type { ShareState } from '$lib/share/link';
	import { copyText } from '$lib/ui/clipboard';
	import { clearChartLink } from '$lib/ui/chartLink';
	import Footer from '$lib/ui/Footer.svelte';
	import { isPhoneLayout } from '$lib/ui/layout';
	import LearnSection from '$lib/ui/LearnSection.svelte';
	import SiteHeader from '$lib/ui/SiteHeader.svelte';

	const msg = $derived(i18n.m);
	const am = $derived(i18n.m.astro);

	const blankForm = (): BirthFormValue => ({ date: '', time: '12:00', place: null, settings: { ...DEFAULT_SETTINGS } });
	let form = $state<BirthFormValue>(blankForm());

	interface MapResult {
		lines: MapLine[];
		jdUT: number;
		zodiac: Zodiac;
		birth: GeoPoint;
		share: ShareState;
	}
	let result = $state.raw<MapResult | null>(null);
	/** The form was cast with "time unknown": no map, and why. */
	let needTime = $state(false);
	/** Someone else's map, opened from a link. */
	let shared = $state(false);
	let error = $state('');
	let shown = $state<MapPlanet[]>([...MAP_PLANETS]);
	let selected = $state<MapLine | null>(null);
	/** The city being checked (the field's place). */
	let city = $state<Place | null>(null);
	let texts = $state<LineTexts | null>(null);
	let copied = $state(false);
	let seq = 0;

	$effect(() => {
		let live = true;
		loadLineTexts(i18n.locale).then((t) => live && (texts = t), () => {});
		return () => {
			live = false;
		};
	});

	onMount(() => {
		initEphemeris().catch(() => (error = msg.errors.engine));
		if (readMapHash(location.hash)) void openShared();
		else {
			clearChartLink();
			try {
				const draft = takeDraft(sessionStorage);
				if (draft) form = draft;
			} catch {}
		}
		const onHash = () => readMapHash(location.hash) && void openShared();
		window.addEventListener('hashchange', onHash);
		return () => {
			seq++;
			window.removeEventListener('hashchange', onHash);
		};
	});

	/** The birth in the address: someone's map, shared. */
	async function openShared() {
		const link = readMapHash(location.hash);
		if (!link) return;
		// The visitor's own map, carried over a language switch: shown as theirs (with the birth place), not as shared.
		const own = takeOwnLink();
		const id = ++seq;
		const place = await resolveSharedPlace(link.place, i18n.locale);
		if (id !== seq) return;
		if (!place) {
			error = msg.errors.linkPlace;
			return;
		}
		form = { date: link.date, time: link.time, place, offsetOverrideMinutes: link.offsetMinutes, settings: { ...DEFAULT_SETTINGS } };
		if (!own) track('open_shared', { mode: 'map' });
		await cast(!own);
	}

	async function cast(fromLink = false) {
		const id = ++seq;
		try {
			await initEphemeris();
		} catch {
			if (id === seq) error = msg.errors.engine;
			return;
		}
		if (id !== seq) return;
		const r = castForm(form, form.settings);
		if (r.kind === 'incomplete') return;
		if (r.kind === 'timeZone' || r.kind === 'calculation') {
			error = msg.errors[r.kind];
			return;
		}
		error = '';
		const { jdUT, lat, lon, timeKnown } = r.chart.input;
		needTime = !timeKnown;
		if (!timeKnown) {
			result = null;
			return;
		}
		shared = fromLink;
		if (!shared && location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		selected = null;
		city = null;
		shown = [...MAP_PLANETS];
		result = { lines: buildLines(skyAt(jdUT)), jdUT, zodiac: form.settings.zodiac, birth: { lat, lon }, share: r.share };
		track('cast', { mode: 'map' });
		if (isPhoneLayout()) window.scrollTo({ top: 0, behavior: 'smooth' });
	}

	function edit() {
		result = null;
		needTime = false;
		selected = null;
		if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
	}

	/** To the home chart, the typed birth carried over (the home page takes the draft). */
	function toChart() {
		try {
			saveDraft($state.snapshot(form), sessionStorage);
		} catch {}
	}

	/** One planet's chip: from all planets, show only it; then add or take away planets; "All" brings all back. */
	function toggle(p: MapPlanet) {
		if (shown.length === MAP_PLANETS.length) shown = [p];
		else if (shown.includes(p)) shown = shown.length === 1 ? [...MAP_PLANETS] : shown.filter((x) => x !== p);
		else shown = MAP_PLANETS.filter((x) => x === p || shown.includes(x));
		if (selected && !shown.includes(selected.planet)) selected = null;
		track('map_filter', { planet: shown.length === MAP_PLANETS.length ? 'all' : p });
	}

	function showAll() {
		shown = [...MAP_PLANETS];
		track('map_filter', { planet: 'all' });
	}

	function pick(line: MapLine | null) {
		selected = line;
		if (line) track('map_line', { planet: line.planet, kind: line.kind });
	}

	async function copyLink() {
		if (!result) return;
		if (await copyText(mapUrl(location.origin, mapFragment(result.share)))) {
			copied = true;
			track('share_link', { mode: 'map' });
			setTimeout(() => (copied = false), 2200);
		}
	}

	const lineName = (l: Pick<MapLine, 'planet' | 'kind'>) => am.line(msg.bodies[l.planet], am.kinds[l.kind]);
	const kmText = (n: NearLine) => am.city.distance(n.km.toLocaleString(i18n.locale), n.side);

	const birthNear = $derived(result ? linesNear(result.lines, result.birth) : []);
	const cityPoint = $derived<GeoPoint | null>(city ? { lat: city.lat, lon: city.lon } : null);
	const cityNear = $derived(result && cityPoint ? linesNear(result.lines, cityPoint) : []);
	const cityAngles = $derived(result && cityPoint ? anglesAt(result.jdUT, cityPoint, result.zodiac) : null);
	$effect(() => {
		if (city) track('map_city', {});
	});
	// Tell the language switcher what to take along: the map on screen, or the form being filled in.
	$effect(() => {
		onScreen.mode = result ? 'chart' : 'form';
		onScreen.fragment = result ? mapFragment(result.share) : null;
		onScreen.form = form;
		onScreen.home = null;
	});
	let needEl = $state<HTMLElement>();
	$effect(() => {
		if (needTime) void tick().then(() => needEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
	});
	let lineCard = $state<HTMLElement>();
	$effect(() => {
		if (selected && isPhoneLayout()) void tick().then(() => lineCard?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
	});
</script>

{#snippet near(list: NearLine[])}
	{#if list.length}
		<ul class="near">
			{#each list as n (lineKey(n.line.planet, n.line.kind))}
				<li>
					<button type="button" class="p-{n.line.planet}" onclick={() => pick(n.line)}>
						<span class="glyph" aria-hidden="true">{BODY_GLYPHS[n.line.planet].glyph}</span>
						<span class="name">{lineName(n.line)}</span>
						<span class="km">{kmText(n)}</span>
						<span class="strength" class:strong={n.strong}>{n.strong ? am.city.strong : am.city.felt}</span>
					</button>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="none">{am.city.none}</p>
	{/if}
{/snippet}

<SiteHeader page="astrocartography" />

<section class="hero" class:result={!!result}>
	<div class="stage">
		<div class="map-card">
			{#if result}
				<div class="chips" role="group" aria-label={am.map.filter}>
					<button type="button" class="chip all" aria-pressed={shown.length === MAP_PLANETS.length} onclick={showAll}>{am.map.all}</button>
					{#each MAP_PLANETS as p (p)}
						<button type="button" class="chip p-{p}" aria-pressed={shown.includes(p) && shown.length < MAP_PLANETS.length} aria-label={msg.bodies[p]} title={msg.bodies[p]} onclick={() => toggle(p)}>
							<span aria-hidden="true">{BODY_GLYPHS[p].glyph}</span>
						</button>
					{/each}
				</div>
			{/if}
			<WorldMap lines={result?.lines ?? []} {shown} {selected} marker={cityPoint} home={result?.birth ?? null} onpick={pick} />
			{#if result}
				{#if selected}
					<div class="line-card p-{selected.planet}" bind:this={lineCard} aria-live="polite">
						<h2><span aria-hidden="true">{BODY_GLYPHS[selected.planet].glyph}</span> {lineName(selected)}</h2>
						<p>{texts?.[lineKey(selected.planet, selected.kind)] ?? ''}</p>
						<button type="button" class="close" aria-label={am.map.close} onclick={() => (selected = null)}>×</button>
					</div>
				{:else}
					<p class="hint">{am.map.hint}</p>
				{/if}
			{/if}
		</div>
	</div>
	<div class="panel">
		{#if error}<p class="err">{error}</p>{/if}
		{#if result}
			<div class="check">
				<PlaceSearch bind:place={city} idSuffix="-city" label={am.city.label} placeholder={am.city.placeholder} />
				{#if city && cityAngles}
					<h3>{am.city.near}</h3>
					{@render near(cityNear)}
					<p class="angles">{am.city.angles(msg.signs[cityAngles.rising], msg.signs[cityAngles.mc])}</p>
				{/if}
			</div>
			{#if !shared}
				<div class="birth">
					<h3>{am.city.birth}</h3>
					{@render near(birthNear)}
				</div>
			{/if}
			<p class="reflect">{am.reflect}</p>
			<button type="button" class="ghost" onclick={copyLink}>{copied ? am.copied : am.copyLink}</button>
			<button type="button" class="edit" onclick={edit}>{msg.buttons.editDetails}</button>
		{:else}
			<h1>{am.titleBefore}<br /><i>{am.titleAccent}</i></h1>
			<p class="lede">{am.lede}</p>
			<BirthForm bind:value={form} oncast={() => cast()} settingsMode="none" submitLabel={am.showMap} />
			{#if needTime}
				<!-- Under the button that was just pressed, where the eye is. -->
				<div class="need" role="status" bind:this={needEl}>
					<p>{am.needTime}</p>
					<a href={pagePath(i18n.locale, 'home')} onclick={toChart} data-sveltekit-reload>{am.seeChart}</a>
				</div>
			{:else}
				<p class="note">{am.timeNote}</p>
			{/if}
		{/if}
	</div>
</section>

{#if result}
	<section class="lines">
		<h2>{am.listTitle}</h2>
		<div class="groups">
			{#each MAP_PLANETS as p (p)}
				<div class="group p-{p}">
					<h3><span aria-hidden="true">{BODY_GLYPHS[p].glyph}</span> {msg.bodies[p]}</h3>
					{#each ['asc', 'dsc', 'mc', 'ic'] as const as kind (kind)}
						<details>
							<summary>{lineName({ planet: p, kind })}</summary>
							<p>{texts?.[lineKey(p, kind)] ?? ''}</p>
						</details>
					{/each}
				</div>
			{/each}
		</div>
	</section>
{/if}

<LearnSection label={msg.faq.title} intro={msg.faq.intro.astro} items={msg.faq.astro} />
<Footer />

<style>
	.hero { flex: 1 0 auto; display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(20rem, 1fr); gap: clamp(1.75rem, 3vw, 3.5rem); align-items: center; width: 100%; max-width: 100rem; min-height: calc(100svh - 4rem); margin: 0 auto; padding: 0.5rem 1.75rem 1.125rem; }
	/* With a map the page runs on: no full-window hero leaving a gap above the lines. */
	.hero.result { align-items: start; min-height: 0; flex: none; }
	.stage { min-width: 0; }
	.map-card { display: flex; flex-direction: column; gap: 0.75rem; background: var(--bg); border-radius: 0.875rem; box-shadow: 0 0 2rem 0.75rem var(--bg); padding: 0.5rem; }
	/* Each planet's colour, as on the map. */
	.hero, .lines {
		--p-sun: #f2c14e; --p-moon: #d9d9e6; --p-mercury: #9fd27f; --p-venus: #f392b4; --p-mars: #ff6b4a;
		--p-jupiter: #e5a45a; --p-saturn: #bfae8e; --p-uranus: #4fd3db; --p-neptune: #7b97f7; --p-pluto: #c68cf2;
	}
	:global(:root[data-theme='light']) .hero, :global(:root[data-theme='light']) .lines {
		--p-sun: #875a00; --p-moon: #5d5d73; --p-mercury: #336b21; --p-venus: #b8345f; --p-mars: #c0341a;
		--p-jupiter: #9c5815; --p-saturn: #6f6044; --p-uranus: #0c6a73; --p-neptune: #2b49b8; --p-pluto: #7737a8;
	}
	.p-sun { --c: var(--p-sun); } .p-moon { --c: var(--p-moon); } .p-mercury { --c: var(--p-mercury); } .p-venus { --c: var(--p-venus); }
	.p-mars { --c: var(--p-mars); } .p-jupiter { --c: var(--p-jupiter); } .p-saturn { --c: var(--p-saturn); } .p-uranus { --c: var(--p-uranus); }
	.p-neptune { --c: var(--p-neptune); } .p-pluto { --c: var(--p-pluto); }
	.chips { display: flex; flex-wrap: wrap; gap: 0.375rem; }
	.chip { flex: none; display: inline-grid; place-items: center; min-width: 2.25rem; height: 2.25rem; padding: 0 0.625rem; border: 1px solid var(--line); border-radius: 999px; background: transparent; color: var(--c, var(--ink)); font: 500 1.125rem/1 var(--sans); cursor: pointer; }
	.chip.all { font-size: 0.8125rem; color: var(--dim); }
	.chip[aria-pressed='true'] { border-color: var(--c, var(--metal)); background: color-mix(in srgb, var(--c, var(--metal)) 16%, transparent); color: var(--c, var(--ink)); }
	.chip:hover { border-color: var(--c, var(--metal)); transform: none; }
	.hint { margin: 0; color: var(--dim); font-size: 0.8125rem; text-align: center; }
	.line-card { position: relative; padding: 0.875rem 2.75rem 0.875rem 1rem; border: 1px solid var(--line); border-left: 3px solid var(--c); border-radius: 0.5rem; background: var(--panel); }
	.line-card h2 { margin: 0 0 0.375rem; font: 500 1.125rem/1.25 var(--serif); }
	.line-card h2 span { color: var(--c); }
	.line-card p { margin: 0; color: var(--dim); font-size: 0.9375rem; line-height: 1.55; }
	.close { position: absolute; top: 0.5rem; right: 0.5rem; display: grid; place-items: center; width: 2rem; height: 2rem; padding: 0; border: 1px solid var(--line); border-radius: 50%; background: none; color: var(--ink); font: 400 1.125rem/1 var(--sans); }
	.close:hover { border-color: var(--metal); color: var(--metal); transform: none; }
	h1 { font: 400 clamp(2.375rem, 4.6vw, 3.625rem)/1.02 var(--serif); margin: 0 0 0.875rem; letter-spacing: -0.01em; }
	h1 i { color: var(--metal); }
	.lede { color: var(--dim); margin: 0 0 1.375rem; max-width: 38ch; }
	.note { margin: 0.75rem 0 0; color: var(--dim); font-size: 0.75rem; }
	.err { color: var(--hard); font-size: 0.8125rem; }
	.need { margin: 1rem 0 0; padding: 0.875rem 1rem; border: 1px solid var(--metal); border-radius: 0.375rem; }
	.need p { margin: 0 0 0.625rem; font-size: 0.875rem; line-height: 1.5; }
	.need a { color: var(--metal); font-size: 0.875rem; }
	.panel, .lines {
		position: relative;
		background: linear-gradient(160deg, color-mix(in srgb, var(--bg) 96%, transparent), color-mix(in srgb, var(--bg2) 94%, transparent));
		border: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
		border-radius: 1.125rem;
		box-shadow: 0 1.875rem 5.625rem -1.875rem color-mix(in srgb, var(--bg) 95%, transparent);
	}
	.panel { padding: 1.875rem 1.875rem 1.625rem; }
	.panel h3 { margin: 1.25rem 0 0.5rem; font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--metal); }
	.near { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.25rem; }
	.near button { display: grid; grid-template-columns: 1.5rem minmax(0, 1fr) auto; grid-template-rows: auto auto; column-gap: 0.5rem; align-items: baseline; width: 100%; padding: 0.5rem 0.625rem; border: 1px solid transparent; border-radius: 0.375rem; background: none; color: var(--ink); text-align: left; cursor: pointer; }
	.near button:hover { border-color: var(--line); transform: none; }
	.glyph { grid-row: 1 / 3; color: var(--c); font-size: 1.125rem; }
	.name { font-size: 0.875rem; font-weight: 500; }
	.km { font: 400 0.75rem var(--mono); color: var(--dim); text-align: right; }
	.strength { grid-column: 2 / 4; font-size: 0.75rem; color: var(--dim); }
	.strength.strong { color: var(--metal); }
	.none, .angles { margin: 0.5rem 0 0; color: var(--dim); font-size: 0.8125rem; line-height: 1.5; }
	.reflect { margin: 1.5rem 0 1rem; color: var(--faint); font-size: 0.75rem; line-height: 1.5; }
	.ghost { width: 100%; padding: 0.75rem; background: transparent; border: 1px solid var(--line); color: var(--ink); font: 500 0.875rem var(--sans); }
	.ghost:hover { border-color: var(--metal); }
	.edit { display: block; margin: 1.25rem auto 0; background: none; border: 0; color: var(--dim); font: 400 0.75rem var(--sans); text-decoration: underline; text-underline-offset: 0.1875rem; }
	.edit:hover { color: var(--metal); transform: none; }
	.lines { width: calc(100% - 3.5rem); max-width: 96.5rem; margin: 0.5rem auto 3rem; padding: 1.125rem 1.75rem 1.75rem; }
	.lines > h2 { margin: 0 0 1rem; padding-top: 0.75rem; border-top: 1px solid var(--line); font: 400 1.625rem/1 var(--serif); }
	.groups { display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: 1.25rem 2rem; }
	.group h3 { margin: 0 0 0.375rem; font: 500 1rem var(--sans); }
	.group h3 span { color: var(--c); }
	details { border-top: 1px solid color-mix(in srgb, var(--line) 60%, transparent); }
	summary { padding: 0.5rem 0; font-size: 0.875rem; cursor: pointer; }
	details p { margin: 0 0 0.75rem; color: var(--dim); font-size: 0.875rem; line-height: 1.55; }
	@media (pointer: coarse) {
		.chip { min-width: 2.75rem; height: 2.75rem; }
		.near button, summary { min-height: 2.75rem; }
		.close { width: 2.75rem; height: 2.75rem; }
		.edit { display: flex; align-items: center; min-height: 2.75rem; padding: 0 1rem; margin-top: 0.75rem; }
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.hero { grid-template-columns: 1fr; padding: 0.375rem 1rem 0.875rem; gap: 0.75rem; min-height: 0; flex: none; }
		.panel { padding: 1.375rem 1.125rem 1.25rem; }
		.lines { width: auto; margin: 0.5rem 1rem 2.5rem; padding: 1rem 1.125rem 1.25rem; }
		.map-card { padding: 0; box-shadow: none; }
		/* One row that scrolls sideways, so the map stays high on the screen. */
		.chips { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding-bottom: 0.125rem; }
	}
</style>
