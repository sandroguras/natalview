<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { track } from '$lib/analytics';
	import { BODY_GLYPHS } from '$lib/astro/glyphs';
	import { initEphemeris } from '$lib/astro/ephemeris';
	import { buildLines, lineDistance, skyAt, type LineKind, type MapLine, type MapPlanet } from '$lib/astro/lines';
	import { DEFAULT_SETTINGS, type Zodiac } from '$lib/astro/types';
	import BirthForm from '$lib/form/BirthForm.svelte';
	import { castForm } from '$lib/form/castForm';
	import { saveDraft, takeDraft, takeOwnLink } from '$lib/form/draft';
	import HomeTabs from '$lib/form/HomeTabs.svelte';
	import PlaceSearch from '$lib/form/PlaceSearch.svelte';
	import type { BirthFormValue, Place } from '$lib/form/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO, pagePath } from '$lib/i18n/locales';
	import { anglesAt, linesNear, type NearLine } from '$lib/map/cityCheck';
	import type { Engine, Projection } from '$lib/map/engine';
	import { loadLineTexts, type LineTexts } from '$lib/map/lineTexts';
	import { mapFragment, mapUrl, readMapHash } from '$lib/map/mapLink';
	import { lineKey, loadCities, loadCityNames, loadOutline, rankPlaces, THEME_KEYS, themeLines, WHY_KM, type LineKey, type MapCity, type RankedCity, type RankedCountry, type Ranking, type ThemeKey } from '$lib/map/places';
	import { lineSchedule, rowTimes } from '$lib/map/timeline';
	import { countryName } from '$lib/places/countryName';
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
		share: ShareState;
		ranking: Ranking;
	}
	let result = $state.raw<MapResult | null>(null);
	/** The form was cast with "time unknown": no map, and why. */
	let needTime = $state(false);
	/** Someone else's map, opened from a link. */
	let shared = $state(false);
	let error = $state('');
	let copied = $state(false);
	let texts = $state<LineTexts | null>(null);
	/** The cities' names in the page's language (their own name where it has none). */
	let names = $state<Record<string, string>>({});
	let seq = 0;

	// The places shown: a theme's countries, each with its cities, timed to land while the lines draw.
	let theme = $state<ThemeKey>('overall');
	interface Row {
		country: RankedCountry;
		/** When its row lands, ms into the build. */
		at: number;
		/** `at`: when the city's row lands if the country is open, else a stagger for when it opens; `star`: its star. */
		cities: { city: RankedCity; at: number; star: number }[];
	}
	/** The countries whose cities are shown (the best one at first). */
	let open = $state<Set<string>>(new Set());
	let rows = $state.raw<Row[]>([]);
	/** Counts the builds, so the table's rows land again with each one. */
	let build = $state(0);
	/** What the "why" panel is about: a city of the table (or the map), or a place looked up. */
	type Picked =
		| { kind: 'city'; code: string; city: RankedCity }
		| { kind: 'place'; place: Place; near: NearLine[]; angles: { rising: number; mc: number } };
	let picked = $state.raw<Picked | null>(null);
	/** The "Check a city" field, and a count that empties it (a new field) when the map moves on to something else. */
	let checked = $state<Place | null>(null);
	let checkField = $state(0);
	function clearCheck() {
		if (!checked) return;
		checked = null;
		checkField++;
	}

	let mapBox = $state<HTMLElement>();
	let engine: Engine | null = null;
	let projection = $state<Projection>('mercator');
	let phone = $state(false);
	let reduced = $state(false);

	let citiesLoad: Promise<MapCity[]> | null = null;
	const cities = () => (citiesLoad ??= loadCities());

	$effect(() => {
		let live = true;
		loadLineTexts(i18n.locale).then((t) => live && (texts = t), () => {});
		loadCityNames(i18n.locale).then((n) => live && (names = n), () => {});
		return () => {
			live = false;
		};
	});

	onMount(() => {
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		phone = isPhoneLayout();
		const onResize = () => (phone = isPhoneLayout());
		window.addEventListener('resize', onResize);
		initEphemeris().catch(() => (error = msg.errors.engine));
		void startMap();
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
			window.removeEventListener('resize', onResize);
			engine?.destroy();
			engine = null;
		};
	});

	/** The map itself loads beside the form (MapLibre and the first tiles), so it is there when the form is cast. */
	async function startMap() {
		if (!mapBox) return;
		try {
			const { createEngine } = await import('$lib/map/engine');
			const e = await createEngine(mapBox, {
				onPick: (code, id) => pickCity(code, id),
				glyph: (p: MapPlanet) => BODY_GLYPHS[p].glyph,
				short: (k: LineKind) => am.kindShort[k],
				km: (n: number) => am.places.km(km(n)),
				reduced,
				locale: i18n.locale
			});
			if (!mapBox) return e.destroy();
			engine = e;
			if (result) {
				engine.setLines(result.lines);
				showTheme(false);
			}
		} catch {
			// No WebGL or no map file: the table still works.
		}
	}

	/** The birth in the address: someone's map, shared. */
	async function openShared() {
		const link = readMapHash(location.hash);
		if (!link) return;
		// The visitor's own map, carried over from another page or a language switch: theirs, not shared.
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
		let list: MapCity[];
		try {
			[, list] = await Promise.all([initEphemeris(), cities()]);
		} catch {
			citiesLoad = null;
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
		const { jdUT, timeKnown } = r.chart.input;
		needTime = !timeKnown;
		if (!timeKnown) {
			result = null;
			return;
		}
		shared = fromLink;
		if (!shared && location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		const lines = buildLines(skyAt(jdUT));
		result = { lines, jdUT, zodiac: form.settings.zodiac, share: r.share, ranking: rankPlaces(lines, list) };
		theme = 'overall';
		clearCheck();
		track('cast', { mode: 'map' });
		await tick();
		engine?.setLines(lines);
		showTheme();
		if (phone) window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
	}

	/** How many countries the table lists: fewer on a phone, where the page runs on under the map. */
	const listed = () => (phone ? 6 : 8);

	/** A theme on the map and in the table: the lines drawn by the laser, the rows landing as they draw. */
	function showTheme(animate = true) {
		if (!result) return;
		picked = null;
		const countries = result.ranking[theme].slice(0, listed());
		const keys = themeLines(countries, countries.length);
		open = new Set(countries.slice(0, 1).map((c) => c.code));
		// The rows on screen land while the lines draw: every country, and the cities of the open one.
		const times = rowTimes(countries.length + (countries[0]?.cities.length ?? 0), lineSchedule(keys).end);
		let i = 0;
		rows = countries.map((country) => {
			const at = times[i++];
			const shown = open.has(country.code);
			return {
				country, at,
				cities: country.cities.map((city, j) => {
					const t = shown ? times[i++] : j * 45;
					return { city, at: t, star: shown ? t : at + j * 60 };
				})
			};
		});
		if (animate) build++;
		const best = countries[0]?.score || 1;
		engine?.show({
			keys,
			stars: rows.flatMap((r) => r.cities.map(({ city, star }) => ({ id: city.id, name: city.name, code: r.country.code, lat: city.lat, lon: city.lon, score: city.score, born: star }))),
			countries: rows.map((r) => ({ code: r.country.code, strength: Math.min(1, r.country.score / best), born: r.at })),
			lon: worldLon()
		});
	}
	const worldLon = () => (rows[0]?.cities[0]?.city.lon ?? 10) - 10;

	/** A country's row opens and closes its cities. */
	function toggleCountry(code: string) {
		const next = new Set(open);
		if (!next.delete(code)) next.add(code);
		open = next;
	}

	function setTheme(t: ThemeKey) {
		if (t === theme && picked) return unpick();
		theme = t;
		clearCheck();
		showTheme();
		track('map_theme', { theme: t });
	}

	/** A city of the table, or tapped on the map (its star, or its country for the country's best city). */
	async function pickCity(code: string, id?: number) {
		const row = rows.find((r) => r.country.code === code);
		const city = row && (row.cities.find((c) => c.city.id === id)?.city ?? row.cities[0]?.city);
		if (!city) return;
		clearCheck();
		if (!open.has(code)) open = new Set([...open, code]);
		picked = { kind: 'city', code, city };
		track('map_pick', { theme });
		const n = ++seq;
		await reveal();
		const outline = await loadOutline(city.id).catch(() => null);
		if (n !== seq) return;
		const lines = whyLines(city);
		engine?.pick({
			id: city.id, name: cityName(city), code, lat: city.lat, lon: city.lon,
			lit: lines.map((w) => w.key), dist: Object.fromEntries(lines.map((w) => [w.key, w.km])), outline
		});
	}

	/** A place looked up in "Check a city": the lines near it, drawn on the map, and the chart's angles there. */
	async function pickPlace(place: Place) {
		if (!result) return;
		const near = linesNear(result.lines, place);
		const city = rows.flatMap((r) => r.cities).find((c) => c.city.id === place.id)?.city;
		picked = { kind: 'place', place, near, angles: anglesAt(result.jdUT, place, result.zodiac) };
		track('map_city', {});
		const n = ++seq;
		await reveal();
		const outline = place.id === null ? null : await loadOutline(place.id).catch(() => null);
		if (n !== seq) return;
		// The lines the panel lists (the nearest four within 700 km), each with a dotted line and its distance; with none
		// that near, the nearest two, so the map still shows where they run.
		const drawn = near.length
			? near.slice(0, 4).map((x) => ({ key: lineKey(x.line), km: x.km }))
			: result.lines
					.map((l) => ({ key: lineKey(l), km: Math.round(lineDistance(place, l).km / 10) * 10 }))
					.sort((a, b) => a.km - b.km)
					.slice(0, 2);
		engine?.pick({
			id: city?.id ?? null, name: placeName(place), code: null, lat: place.lat, lon: place.lon,
			lit: drawn.map((d) => d.key), dist: Object.fromEntries(drawn.map((d) => [d.key, d.km])), outline
		});
	}
	$effect(() => {
		const place = checked;
		if (place) untrack(() => void pickPlace(place));
	});

	function unpick() {
		picked = null;
		clearCheck();
		seq++;
		engine?.unpick(worldLon());
	}

	/** After a pick: on a phone the map comes into view; on a desktop the picked row stays in view over the panel. */
	async function reveal() {
		await tick();
		if (phone) mapBox?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
		else requestAnimationFrame(() => document.querySelector('.trow.on')?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }));
	}

	function toggleProjection() {
		projection = projection === 'mercator' ? 'globe' : 'mercator';
		engine?.setProjection(projection);
		track('map_globe', { on: projection === 'globe' ? 'yes' : 'no' });
	}

	function edit() {
		result = null;
		needTime = false;
		picked = null;
		rows = [];
		engine?.clear();
		clearCheck();
		if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		window.scrollTo({ top: 0, behavior: 'auto' });
	}

	/** To another page, the typed birth carried over (that page takes the draft). */
	function leave() {
		try {
			saveDraft($state.snapshot(form), sessionStorage);
		} catch {}
	}

	async function copyLink() {
		if (!result) return;
		if (await copyText(mapUrl(location.origin, mapFragment(result.share)))) {
			copied = true;
			track('share_link', { mode: 'map' });
			setTimeout(() => (copied = false), 2200);
		}
	}

	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const country = (code: string) => countryName(code, intl, code);
	const flag = (code: string) => (/^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65)) : '');
	const lineName = (l: { planet: MapPlanet; kind: LineKind }) => am.line(msg.bodies[l.planet], am.kinds[l.kind]);
	const keyLine = (key: LineKey) => {
		const [planet, kind] = key.split('-') as [MapPlanet, LineKind];
		return { planet, kind };
	};
	const km = (n: number) => n.toLocaleString(i18n.locale);
	const whyLines = (city: RankedCity) => city.why.filter((w) => w.km < WHY_KM);
	/** A city's name in the page's language. */
	const cityName = (c: { id: number; name: string }) => names[String(c.id)] ?? c.name;
	/** A looked-up place's name: the page's language's for a city on the list, else its own, without region and country. */
	const placeName = (p: Place) => (p.id !== null && names[String(p.id)]) || p.label.split(',')[0].trim();
	const gist = (key: string) => texts?.[key] ?? '';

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
</script>

{#snippet why(p: Picked)}
	<div class="why" aria-live="polite">
		<button type="button" class="back" onclick={unpick}><span aria-hidden="true">←</span> {am.places.back}</button>
		{#if p.kind === 'city'}
			<h4><span class="flag" aria-hidden="true">{flag(p.code)}</span> {am.places.why(cityName(p.city))}<small>{country(p.code)}</small></h4>
			{#each whyLines(p.city).slice(0, 3) as w (w.key)}
				{@const l = keyLine(w.key)}
				<div class="r p-{l.planet}">
					<span class="g" aria-hidden="true">{BODY_GLYPHS[l.planet].glyph}</span>
					<b>{w.km < 15 ? am.places.through(lineName(l)) : am.places.near(lineName(l), km(w.km), w.side)}</b>
					<span>{gist(w.key)}</span>
				</div>
			{/each}
			{#if p.city.hard.length}
				<p class="soft">{am.places.also(p.city.hard.map((h) => `${lineName(keyLine(h.key))} (${gist(h.key)})`).join('; '))}</p>
			{/if}
		{:else}
			<h4>{placeName(p.place)}<small>{am.city.near}</small></h4>
			{#each p.near.slice(0, 4) as n (lineKey(n.line))}
				<div class="r p-{n.line.planet}">
					<span class="g" aria-hidden="true">{BODY_GLYPHS[n.line.planet].glyph}</span>
					<b>{lineName(n.line)} <em class="km">{am.city.distance(km(n.km), n.side)} · <i class:strong={n.strong}>{n.strong ? am.city.strong : am.city.felt}</i></em></b>
					<span>{gist(lineKey(n.line))}</span>
				</div>
			{:else}
				<p class="soft">{am.city.none}</p>
			{/each}
			<p class="soft">{am.city.angles(msg.signs[p.angles.rising], msg.signs[p.angles.mc])}</p>
		{/if}
	</div>
{/snippet}

<SiteHeader page="astrocartography" />

<section class="hero" class:result={!!result}>
	<div class="stage">
		{#if result}
			<div class="themes" role="group" aria-label={am.themesLabel}>
				{#each THEME_KEYS as t (t)}
					<button type="button" class:on={t === theme} aria-pressed={t === theme} onclick={() => setTheme(t)}>{am.themes[t]}</button>
				{/each}
			</div>
		{/if}
		<div class="mapbox" bind:this={mapBox} role="region" aria-label={am.map.label}>
			{#if result}
				<button type="button" class="proj" onclick={toggleProjection}>{projection === 'mercator' ? am.map.globe : am.map.flat}</button>
			{/if}
		</div>
	</div>
	<div class="panel">
		{#if error}<p class="err">{error}</p>{/if}
		{#if result}
			{#if picked?.kind === 'place' && phone}
				<!-- On a phone, a place looked up gets its reasons right under the map, where the page scrolls to. -->
				<div class="whyslot top">{@render why(picked)}</div>
			{/if}
			<h3>{am.places.title}</h3>
			<p class="sub">{am.places.sub}</p>
			<div class="listwrap">
				{#key build}
					<ul class="list" class:go={!reduced}>
						{#each rows as row (row.country.code)}
							{@const isOpen = open.has(row.country.code)}
							<li>
								<button
									type="button" class="crow tr" style:--d="{row.at}ms" aria-expanded={isOpen}
									aria-controls="cities-{row.country.code}" onclick={() => toggleCountry(row.country.code)}
								>
									<span class="flag" style:--i="0" aria-hidden="true">{flag(row.country.code)}</span>
									<span class="cn" style:--i="1">{country(row.country.code)}</span>
									<span class="caret" style:--i="2" aria-hidden="true"><i></i></span>
								</button>
								<div class="cities" id="cities-{row.country.code}">
								{#each isOpen ? row.cities : [] as { city, at } (city.id)}
									{@const near = whyLines(city)}
									<button
										type="button" class="trow tr" class:on={picked?.kind === 'city' && picked.city.id === city.id}
										style:--d="{at}ms" onclick={() => pickCity(row.country.code, city.id)}
									>
										<span style:--i="0"></span>
										<span class="nm" style:--i="1">{cityName(city)}</span>
										<span class="gl" style:--i="2">
											{#each near as w (w.key)}
												{@const l = keyLine(w.key)}
												<i class="p-{l.planet}" title={lineName(l)}>{BODY_GLYPHS[l.planet].glyph}</i>
											{/each}
										</span>
										<span class="km" style:--i="3">{near.length ? (near[0].km < 15 ? am.places.onLine : am.places.km(km(near[0].km))) : ''}</span>
									</button>
								{/each}
								</div>
								{#if phone && picked?.kind === 'city' && picked.code === row.country.code}
									<!-- On a phone the reasons open right under the picked city's country. -->
									{@render why(picked)}
								{/if}
							</li>
						{/each}
					</ul>
				{/key}
			</div>
			{#if picked && !phone}
				<div class="whyslot">{@render why(picked)}</div>
			{/if}
			<div class="check">
				{#key checkField}
					<PlaceSearch bind:place={checked} idSuffix="-city" label={am.city.label} placeholder={am.city.placeholder} />
				{/key}
			</div>
			<p class="reflect">{am.reflect}</p>
			<div class="foot">
				<button type="button" class="ghost" onclick={copyLink}>{copied ? am.copied : am.copyLink}</button>
				<button type="button" class="edit" onclick={edit}>{msg.buttons.editDetails}</button>
			</div>
		{:else}
			<HomeTabs page="astrocartography" onleave={leave} />
			<h1>{am.titleBefore}<br /><i>{am.titleAccent}</i></h1>
			<p class="lede">{am.lede}</p>
			<BirthForm bind:value={form} oncast={() => cast()} settingsMode="none" submitLabel={am.showMap} />
			{#if needTime}
				<!-- Under the button that was just pressed, where the eye is. -->
				<div class="need" role="status" bind:this={needEl}>
					<p>{am.needTime}</p>
					<a href={pagePath(i18n.locale, 'home')} onclick={leave} data-sveltekit-reload>{am.seeChart}</a>
				</div>
			{:else}
				<p class="note">{am.timeNote}</p>
			{/if}
		{/if}
	</div>
</section>

<LearnSection label={msg.faq.title} intro={msg.faq.intro.astro} items={msg.faq.astro} />
<Footer />

<style>
	.hero { flex: 1 0 auto; display: grid; grid-template-columns: minmax(0, 1.65fr) minmax(21rem, 1fr); gap: clamp(1.5rem, 2.5vw, 2.5rem); align-items: center; width: 100%; max-width: 100rem; min-height: calc(100svh - 4rem); margin: 0 auto; padding: 0.5rem 1.75rem 1.125rem; }
	/* With a map: the map and the table fill the window, the table scrolling inside its panel. */
	.hero.result { align-items: stretch; grid-template-rows: minmax(0, 1fr); height: calc(100svh - 4.5rem); min-height: 36rem; flex: none; }
	.stage { min-width: 0; display: flex; flex-direction: column; gap: 0.875rem; }
	.hero:not(.result) .stage { height: min(44rem, calc(100svh - 7rem)); }
	/* Each planet's colour, as on the map. */
	.hero {
		--p-sun: #f2c14e; --p-moon: #d9d9e6; --p-mercury: #9fd27f; --p-venus: #f392b4; --p-mars: #ff6b4a;
		--p-jupiter: #e5a45a; --p-saturn: #bfae8e; --p-uranus: #4fd3db; --p-neptune: #7b97f7; --p-pluto: #c68cf2;
	}
	:global(:root[data-theme='light']) .hero {
		--p-sun: #875a00; --p-moon: #5d5d73; --p-mercury: #336b21; --p-venus: #b8345f; --p-mars: #c0341a;
		--p-jupiter: #9c5815; --p-saturn: #6f6044; --p-uranus: #0c6a73; --p-neptune: #2b49b8; --p-pluto: #7737a8;
	}
	.p-sun { --c: var(--p-sun); } .p-moon { --c: var(--p-moon); } .p-mercury { --c: var(--p-mercury); } .p-venus { --c: var(--p-venus); }
	.p-mars { --c: var(--p-mars); } .p-jupiter { --c: var(--p-jupiter); } .p-saturn { --c: var(--p-saturn); } .p-uranus { --c: var(--p-uranus); }
	.p-neptune { --c: var(--p-neptune); } .p-pluto { --c: var(--p-pluto); }

	.themes { display: flex; gap: 0.5rem; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; flex: none; }
	.themes button { flex: none; min-height: 2.5rem; padding: 0 1rem; border: 1px solid var(--line); border-radius: 999px; background: transparent; color: var(--dim); font: 500 0.875rem var(--sans); white-space: nowrap; }
	.themes button:hover { color: var(--ink); border-color: var(--metal); transform: none; }
	.themes button.on { border-color: var(--metal); color: var(--ink); background: color-mix(in srgb, var(--metal) 14%, transparent); }

	.mapbox { position: relative; flex: 1; min-height: 0; border: 1px solid var(--line); border-radius: 0.875rem; overflow: hidden; background: var(--bg2); }
	.mapbox :global(.maplibregl-map) { position: absolute; inset: 0; font: 0.75rem var(--sans); }
	.mapbox :global(.map-overlay) { position: absolute; inset: 0; pointer-events: none; z-index: 1; }
	.mapbox :global(.maplibregl-ctrl-bottom-right), .mapbox :global(.maplibregl-ctrl-bottom-left) { z-index: 2; }
	.mapbox :global(.maplibregl-ctrl-group) { background: var(--panel); border: 1px solid var(--line); box-shadow: none; }
	.mapbox :global(.maplibregl-ctrl-group button + button) { border-top: 1px solid var(--line); }
	:global(:root[data-theme='dark']) .mapbox :global(.maplibregl-ctrl-icon), :global(:root[data-theme='dark']) .mapbox :global(.maplibregl-ctrl-attrib-button) { filter: invert(1) opacity(0.8); }
	.mapbox :global(.maplibregl-ctrl-attrib) { background: color-mix(in srgb, var(--panel) 80%, transparent); color: var(--dim); }
	.mapbox :global(.maplibregl-ctrl-attrib a) { color: var(--dim); }
	.proj { position: absolute; top: 0.625rem; right: 0.625rem; z-index: 2; min-height: 2.25rem; padding: 0 0.875rem; border: 1px solid var(--line); border-radius: 999px; background: color-mix(in srgb, var(--panel) 88%, transparent); color: var(--ink); font: 500 0.8125rem var(--sans); }
	.proj:hover { border-color: var(--metal); transform: none; }

	h1 { font: 400 clamp(2.375rem, 4.6vw, 3.625rem)/1.02 var(--serif); margin: 0 0 0.875rem; letter-spacing: -0.01em; }
	h1 i { color: var(--metal); }
	.lede { color: var(--dim); margin: 0 0 1.375rem; max-width: 40ch; }
	.note { margin: 0.75rem 0 0; color: var(--dim); font-size: 0.75rem; }
	.err { color: var(--hard); font-size: 0.8125rem; }
	.need { margin: 1rem 0 0; padding: 0.875rem 1rem; border: 1px solid var(--metal); border-radius: 0.375rem; }
	.need p { margin: 0 0 0.625rem; font-size: 0.875rem; line-height: 1.5; }
	.need a { color: var(--metal); font-size: 0.875rem; }

	.panel {
		position: relative; min-width: 0; display: flex; flex-direction: column;
		background: linear-gradient(160deg, color-mix(in srgb, var(--bg) 96%, transparent), color-mix(in srgb, var(--bg2) 94%, transparent));
		border: 1px solid color-mix(in srgb, var(--line) 55%, transparent); border-radius: 1.125rem;
		box-shadow: 0 1.875rem 5.625rem -1.875rem color-mix(in srgb, var(--bg) 95%, transparent);
		padding: 1.875rem 1.875rem 1.625rem;
	}
	.hero.result .panel { padding: 1.375rem 1.375rem 1.125rem; min-height: 0; overflow: auto; scrollbar-width: thin; }
	.panel h3 { margin: 0; font: 600 0.6875rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--metal); }
	.sub { margin: 0.375rem 0 0.75rem; color: var(--dim); font-size: 0.8125rem; line-height: 1.45; }
	.listwrap { flex: 1 1 0; min-height: 7.5rem; overflow: auto; margin: 0 -0.375rem; padding: 0 0.375rem; scrollbar-width: thin; }
	.list { --k: 0.6; list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
	.list li { margin: 0 0 0.375rem; }
	/* A country: a row that opens and closes its cities, a caret at the end. */
	.crow { width: 100%; display: grid; grid-template-columns: 1.625rem 1fr auto; align-items: center; gap: 0.5rem; min-height: 2.5rem; padding: 0.375rem 0.5rem; border: 0; border-radius: 0.375rem; background: none; color: var(--ink); text-align: left; }
	.crow:hover { background: color-mix(in srgb, var(--metal) 7%, transparent); transform: none; }
	/* The arrow is the caret's child: the row's landing animation sets the caret's own transform. */
	.crow .caret { display: grid; place-items: center; width: 1rem; height: 1rem; margin-right: 0.125rem; }
	.crow .caret i { width: 0.4375rem; height: 0.4375rem; border-right: 1.5px solid var(--dim); border-bottom: 1.5px solid var(--dim); transform: translateY(-0.125rem) rotate(45deg); transition: transform 0.24s ease-in-out; }
	.crow[aria-expanded='true'] .caret i { transform: translateY(0.125rem) rotate(225deg); }
	.cn { font: 500 0.9375rem var(--sans); }
	.flag { font-size: 1.25rem; line-height: 1; }
	.trow { width: 100%; display: grid; grid-template-columns: 1.625rem minmax(0, 1fr) auto auto; align-items: center; gap: 0.5rem; min-height: 2.25rem; padding: 0.3125rem 0.5rem; border: 0; border-top: 1px solid color-mix(in srgb, var(--line) 55%, transparent); border-radius: 0; background: none; color: var(--ink); text-align: left; font: 400 0.84375rem var(--sans); }
	.trow:hover { background: color-mix(in srgb, var(--metal) 7%, transparent); transform: none; }
	.trow.on { background: color-mix(in srgb, var(--metal) 14%, transparent); box-shadow: inset 2px 0 0 var(--metal); }
	.nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.gl { display: flex; gap: 0.3125rem; font-size: 0.875rem; }
	.gl i { font-style: normal; color: var(--c); }
	.trow .km { min-width: 4rem; font: 400 0.75rem var(--mono); color: var(--dim); text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
	/* Rows land as the natal chart's table rows do: top to bottom, out of a soft blur, with a brief flare of laser light. */
	.go .tr > :global(*) { opacity: 0; animation: row-in calc(0.7s * var(--k)) cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: calc(var(--d) + var(--i, 0) * 40ms * var(--k)); }
	.go .tr { animation: flare calc(1.3s * var(--k)) ease-out; animation-delay: var(--d); }
	@keyframes row-in { from { opacity: 0; filter: blur(0.25rem); transform: translateY(-0.375rem); } to { opacity: 1; filter: none; transform: none; } }
	@keyframes flare { 0% { background-color: color-mix(in srgb, var(--laser) 38%, transparent); box-shadow: inset 0 0 1rem color-mix(in srgb, var(--laser) 55%, transparent); text-shadow: 0 0 0.625rem var(--laser); } 100% { box-shadow: inset 0 0 0 transparent; text-shadow: none; } }

	.whyslot { flex: 0 0 auto; max-height: 45%; overflow: auto; margin-top: 0.625rem; }
	.whyslot.top { margin: 0 0 1rem; }
	.why { border: 1px solid var(--line); border-left: 3px solid var(--metal); border-radius: 0.5rem; padding: 0.75rem 0.875rem; background: var(--panel); }
	.list .why { margin: 0.25rem 0 0.625rem; }
	.back { display: inline-flex; align-items: center; gap: 0.375rem; margin: 0 0 0.5rem; padding: 0; border: 0; background: none; color: var(--metal); font: 500 0.8125rem var(--sans); }
	.back:hover { transform: none; text-decoration: underline; }
	.why h4 { margin: 0 0 0.375rem; font: 500 1.25rem/1.2 var(--serif); }
	.why h4 small { display: block; font: 400 0.8125rem var(--sans); color: var(--dim); margin-top: 0.125rem; }
	.r { display: grid; grid-template-columns: 1.25rem 1fr; gap: 0.25rem 0.5rem; margin: 0.5rem 0 0; font-size: 0.84375rem; }
	.r b { font-weight: 600; }
	.r .g { grid-row: span 2; font-size: 1rem; color: var(--c); }
	.r > span:last-child { color: var(--dim); }
	.r em { font-style: normal; font-weight: 400; color: var(--dim); }
	.r em i { font-style: normal; }
	.r em i.strong { color: var(--metal); }
	.soft { margin: 0.625rem 0 0; font-size: 0.78125rem; color: var(--dim); line-height: 1.45; }

	.check { margin-top: 0.75rem; padding-top: 0.625rem; border-top: 1px solid var(--line); flex: none; }
	.reflect { margin: 0.625rem 0; color: var(--faint); font-size: 0.71875rem; line-height: 1.5; flex: none; }
	.foot { flex: none; display: flex; align-items: center; gap: 0.75rem; }
	.ghost { flex: 1; min-width: 0; padding: 0.625rem; background: transparent; border: 1px solid var(--line); color: var(--ink); font: 500 0.8125rem var(--sans); }
	.ghost:hover { border-color: var(--metal); }
	.edit { flex: none; padding: 0.5rem 0.25rem; background: none; border: 0; color: var(--dim); font: 400 0.75rem var(--sans); text-decoration: underline; text-underline-offset: 0.1875rem; }
	.edit:hover { color: var(--metal); transform: none; }

	@media (prefers-reduced-motion: reduce) {
		.tr > :global(*) { opacity: 1; }
	}
	@media (pointer: coarse) {
		.trow { min-height: 2.75rem; }
		.themes button { min-height: 2.75rem; }
		.proj { min-height: 2.75rem; }
		.mapbox :global(.maplibregl-ctrl-group button) { width: 2.5rem; height: 2.5rem; }
		.ghost, .edit { min-height: 2.75rem; }
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.hero, .hero.result { grid-template-columns: 1fr; grid-template-rows: none; padding: 0.375rem 1rem 0.875rem; gap: 0.75rem; height: auto; min-height: 0; flex: none; }
		/* The form first on a phone, the empty map under it. */
		.hero:not(.result) .stage { height: 15rem; order: 1; }
		.hero.result .stage { gap: 0.625rem; }
		.mapbox { flex: none; height: 21.25rem; }
		.hero:not(.result) .mapbox { height: 100%; }
		.panel, .hero.result .panel { padding: 1.25rem 1rem 1.125rem; overflow: visible; }
		/* Phones: the table runs its full length; the reasons open under the picked city's country. */
		.listwrap { flex: none; min-height: 0; overflow: visible; }
	}
</style>
