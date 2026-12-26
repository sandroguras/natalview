<script lang="ts">
	import { onMount } from 'svelte';
	import { sameText } from '$lib/places/normalize';
	import { loadPlaces, searchPlaces, type PlaceHit } from '$lib/places/search';
	import type { Place } from './types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { countryName } from '$lib/places/countryName';
	import { cityNames, localizedPlace } from '$lib/places/localized';
	import { placeLabel, shownRegion } from '$lib/places/label';

	let {
		place = $bindable(),
		idSuffix = '',
		label,
		placeholder
	}: {
		place: Place | null;
		idSuffix?: string;
		/** The field's label and hint when it is not the birth place (the map's city check). */
		label?: string;
		placeholder?: string;
	} = $props();
	const msg = $derived(i18n.m);

	let query = $state(place?.label ?? '');
	let hits = $state<PlaceHit[]>([]);
	let names = $state.raw<Record<string, string>>({});
	let active = $state(0);
	let open = $state(false);
	let error = $state('');
	let manual = $state(false);
	let zones = $state<string[]>([]);
	let mLat = $state('');
	let mLon = $state('');
	let mTz = $state('UTC');
	let seq = 0;

	onMount(() => {
		try {
			zones = Intl.supportedValuesOf('timeZone');
		} catch {
			zones = ['UTC'];
		}
		mTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
	});

	// A place set from outside (a share link, "Edit details") shows its name. Only a change of place does
	// this, never typing: syncing on every keystroke put the old name back and made the field uneditable.
	let shownPlace = place;
	$effect(() => {
		const p = place;
		if (p === shownPlace) return;
		shownPlace = p;
		if (p) query = p.label;
	});

	async function onInput(e: Event & { currentTarget: HTMLInputElement }) {
		// Read the field itself: the input handler can run before the bound value updates.
		query = e.currentTarget.value;
		// A stray space or a case change must not silently drop the chosen city (that left "Cast" disabled).
		if (place && sameText(query, place.label)) return;
		place = null;
		error = '';
		const field = e.currentTarget;
		const q = query;
		const my = ++seq;
		hits = [];
		open = false;
		if (!q.trim()) return;
		try {
			const [idx, translations] = await Promise.all([loadPlaces(q), cityNames(i18n.locale)]);
			if (my !== seq) return;

			names = translations;
			hits = searchPlaces(idx, q);
			active = 0;
			open = document.activeElement === field;
		} catch {
			if (my === seq) error = msg.place.loadError;
		}
	}

	/** The country in the visitor's language. */
	const country = (h: PlaceHit) => countryName(h.countryCode, LOCALE_INFO[i18n.locale].intl, h.country);
	const display = (h: PlaceHit) => localizedPlace(h, h.countryCode, i18n.locale, names);

	function choose(h: PlaceHit) {
		++seq;
		const local = display(h);
		place = {
			id: h.id,
			lookupName: local.lookupName,
			label: placeLabel(local, country(h)),
			lat: h.lat,
			lon: h.lon,
			tz: h.tz
		};
		shownPlace = place;
		query = place.label;
		open = false;
	}

	function onKey(e: KeyboardEvent) {
		if (!open || !hits.length) return;
		if (e.key === 'ArrowDown') {
			active = (active + 1) % hits.length;
			e.preventDefault();
		} else if (e.key === 'ArrowUp') {
			active = (active - 1 + hits.length) % hits.length;
			e.preventDefault();
		} else if (e.key === 'Enter') {
			choose(hits[active]);
			e.preventDefault();
		} else if (e.key === 'Escape') open = false;
	}

	function applyManual() {
		const lat = Number(mLat);
		const lon = Number(mLon);
		if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
			error = msg.place.rangeError;
			return;
		}
		error = '';
		place = { id: null, label: `${lat.toFixed(4)}, ${lon.toFixed(4)}`, lat, lon, tz: mTz };
		shownPlace = place;
		query = place.label;
	}
</script>

<div class="field">
	<label for={`place${idSuffix}`}>{label ?? msg.place.label}</label>
	{#if !manual}
		<div class="combo">
			<input
				id={`place${idSuffix}`}
				type="text"
				autocomplete="off"
				spellcheck="false"
				placeholder={placeholder ?? msg.place.placeholder}
				role="combobox"
				aria-expanded={open}
				aria-controls={`place-list${idSuffix}`}
				aria-autocomplete="list"
				value={query}
				onfocus={() => {
					const locale = i18n.locale;
					void cityNames(locale).then((translations) => {
						if (i18n.locale === locale) names = translations;
					});
				}}
				oninput={onInput}
				onkeydown={onKey}
				onblur={(e) => {
					const field = e.currentTarget;
					setTimeout(() => {
						if (document.activeElement !== field) open = false;
					}, 150);
				}}
			/>
			{#if open && query.trim()}
				<ul id={`place-list${idSuffix}`} role="listbox">
					{#each hits as h, i (h.id)}
						{@const local = display(h)}
						<li role="option" aria-selected={i === active}>
							<button
								type="button"
								class:active={i === active}
								onmousedown={(e) => e.preventDefault()}
								onclick={() => choose(h)}
							>
								<span class="nm">{local.name}</span>
								<span class="rg">{[shownRegion(local), country(h)].filter(Boolean).join(', ')}</span>
								{#if h.formerly && !sameText(h.formerly, local.name)}<span class="fm">
										{msg.place.formerly(h.formerly)}
									</span>{:else if h.alsoKnownAs && !sameText(h.alsoKnownAs, local.name)}<span
										class="fm"
									>
										{msg.place.also(h.alsoKnownAs)}
									</span>{/if}
							</button>
						</li>
					{:else}
						<li class="none">{msg.place.noMatch}</li>
					{/each}
				</ul>
			{/if}
		</div>
		<button type="button" class="link" onclick={() => (manual = true)}>{msg.place.useCoordinates}</button>
	{:else}
		<div class="manual">
			<input
				aria-label={msg.place.latitude}
				placeholder={msg.place.latitudePlaceholder}
				inputmode="decimal"
				bind:value={mLat}
			/>
			<input
				aria-label={msg.place.longitude}
				placeholder={msg.place.longitudePlaceholder}
				inputmode="decimal"
				bind:value={mLon}
			/>
			<select aria-label={msg.place.timeZone} bind:value={mTz}>
				{#each zones as z}<option value={z}>{z}</option>{/each}
			</select>
			<button type="button" class="ghost" onclick={applyManual}>{msg.place.useThese}</button>
		</div>
		<button type="button" class="link" onclick={() => (manual = false)}>{msg.place.useCity}</button>
	{/if}
	{#if error}<p class="err">{error}</p>{/if}
</div>

<style>
	.field {
		margin-bottom: 0.875rem;
	}
	label {
		display: block;
		font-size: 0.8125rem;
		font-weight: 600;
		color: var(--ink);
		margin: 0 0 0.375rem;
	}
	.combo {
		position: relative;
	}
	input::placeholder {
		color: var(--faint);
	}
	input,
	select {
		width: 100%;
		background: var(--panel);
		border: 1px solid var(--line);
		color: var(--ink);
		font: 500 0.9375rem var(--sans);
		padding: 0.625rem 0.75rem;
		outline: 0;
		border-radius: 0.625rem;
	}
	select {
		background-color: var(--bg);
	}
	input:focus,
	select:focus {
		border-color: var(--metal);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--metal) 16%, transparent);
	}
	ul {
		position: absolute;
		left: 0;
		right: 0;
		top: 100%;
		z-index: 20;
		margin: 0.25rem 0 0;
		padding: 0.25rem;
		list-style: none;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
		box-shadow: 0 0.75rem 2rem #0006;
		max-height: 20rem;
		overflow: auto;
	}
	li button {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0 0.625rem;
		width: 100%;
		text-align: left;
		background: none;
		border: 0;
		color: var(--ink);
		padding: 0.5rem;
		font: 400 0.875rem var(--sans);
		border-radius: var(--control-radius);
	}
	li button:hover,
	li button.active {
		background: color-mix(in srgb, var(--metal) 14%, transparent);
		transform: none;
	}
	.nm {
		font-weight: 600;
	}
	.rg {
		color: var(--dim);
		font-size: 0.8125rem;
	}
	.fm {
		grid-column: 1 / -1;
		color: var(--metal);
		font-size: 0.75rem;
	}
	.none {
		padding: 0.625rem;
		color: var(--dim);
		font-size: 0.8125rem;
	}
	/* At least 24px tall for a mouse too (WCAG 2.5.8); touch gets 44px below. */
	.link {
		min-height: 1.5rem;
		background: none;
		border: 0;
		padding: 0.375rem 0 0;
		color: var(--dim);
		font: 400 0.75rem var(--sans);
		text-decoration: underline;
		text-underline-offset: 0.1875rem;
	}
	.link:hover {
		color: var(--metal);
		transform: none;
	}
	.manual {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.625rem;
	}
	.manual select {
		grid-column: 1 / -1;
	}
	.ghost {
		grid-column: 1 / -1;
		padding: 0.625rem;
		background: transparent;
		border: 1px solid var(--line);
		color: var(--ink);
	}
	.err {
		color: var(--hard);
		font-size: 0.75rem;
		margin: 0.375rem 0 0;
	}
	/* Touch: 44px targets, 16px text (iOS zooms into smaller inputs), and air between the field and its link. */
	@media (pointer: coarse) {
		input,
		select {
			font-size: 1rem;
			min-height: 2.75rem;
		}
		.link {
			display: inline-flex;
			align-items: center;
			min-height: 2.75rem;
			padding: 0;
			margin-top: 0;
			font-size: 0.8125rem;
		}
		li button {
			min-height: 2.75rem;
			align-content: center;
			padding: 0.625rem 0.5rem;
		}
		.ghost {
			min-height: 2.75rem;
		}
	}
</style>
