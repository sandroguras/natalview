<script lang="ts">
	import { ASPECT_GLYPHS } from '$lib/astro/glyphs';
	import { ASTEROIDS, type AdvancedSettings, type AspectType } from '$lib/astro/types';
	import { ASPECT_TYPES, MAX_ORB, ORB_STEP, parseAdvanced } from '$lib/astro/advanced';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { saveAdvanced } from './advancedPreferences';

	let { value = $bindable() }: { value: AdvancedSettings | undefined } = $props();
	const msg = $derived(i18n.m);
	const options = Array.from({ length: MAX_ORB / ORB_STEP + 1 }, (_, i) => i * ORB_STEP);
	const number = $derived(new Intl.NumberFormat(i18n.locale));
	const current = $derived<AdvancedSettings>(value ?? { disabled: [], orbs: {}, asteroids: [] });

	function change(patch: Partial<AdvancedSettings> | null) {
		value = patch ? parseAdvanced({ ...current, ...patch }) : undefined;
		saveAdvanced(value);
	}
	function toggle<T>(items: T[], item: T): T[] {
		return items.includes(item) ? items.filter((x) => x !== item) : [...items, item];
	}
	function setOrb(type: AspectType, choice: string) {
		const orbs = { ...current.orbs };
		if (choice === '') delete orbs[type];
		else orbs[type] = Number(choice);
		change({ orbs });
	}
</script>

<div class="heading">
	<strong>{msg.form.orbs}</strong>
	<button type="button" disabled={!value} onclick={() => change(null)}>{msg.form.resetAdvanced}</button>
</div>
<p>{msg.form.orbHint}</p>
{#each ASPECT_TYPES as type (type)}
	{@const off = current.disabled.includes(type)}
	<div class="row">
		<label>
			<input
				type="checkbox"
				checked={!off}
				onchange={() => change({ disabled: toggle(current.disabled, type) })}
			/>
			<span aria-hidden="true">{ASPECT_GLYPHS[type]}</span>
			<span class="name">{msg.aspects[type]}</span>
		</label>
		<select
			aria-label={msg.aspects[type] + ' · ' + msg.pair.orb}
			disabled={off}
			value={String(current.orbs[type] ?? '')}
			onchange={(e) => setOrb(type, e.currentTarget.value)}
		>
			<option value="">{msg.form.autoOrb}</option>
			{#each options as n (n)}
				<option value={String(n)}>{number.format(n)}°</option>
			{/each}
		</select>
	</div>
{/each}
<fieldset>
	<legend>{msg.form.asteroids}</legend>
	<div class="bodies">
		{#each ASTEROIDS as id (id)}
			<label>
				<input
					type="checkbox"
					checked={current.asteroids.includes(id)}
					onchange={() => change({ asteroids: toggle(current.asteroids, id) })}
				/>{msg.bodies[id]}
			</label>
		{/each}
	</div>
</fieldset>

<style>
	.heading,
	.row,
	label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		font-size: 0.875rem;
	}
	.heading,
	.row {
		justify-content: space-between;
		margin-top: 0.25rem;
	}
	button {
		background: transparent;
		color: var(--metal);
		border: 0;
		padding: 0;
		min-height: 2.75rem;
		min-width: 2.75rem;
		font-size: 0.8125rem;
	}
	button:disabled,
	select:disabled {
		opacity: 0.55;
		cursor: default;
		transform: none;
	}
	p {
		font: 400 0.8125rem/1.45 var(--sans);
		color: var(--dim);
		margin: 0 0 0.75rem;
	}
	label {
		flex: 1;
		cursor: pointer;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	label:has(input:not(:checked)) {
		color: var(--dim);
	}
	input {
		margin: 0;
		flex: none;
		width: 1.125rem;
		height: 1.125rem;
		accent-color: var(--metal);
		cursor: pointer;
	}
	span[aria-hidden] {
		color: var(--metal);
		font-size: 1.125rem;
		width: 1.125rem;
		text-align: center;
	}
	.name::first-letter {
		text-transform: uppercase;
	}
	select {
		background-color: var(--bg);
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		padding-left: 0.625rem;
		color: var(--ink);
		font: 500 1rem var(--sans);
		height: 2.75rem;
		min-width: 5.5rem;
	}
	:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	fieldset {
		border: 0;
		padding: 0;
		min-width: 0;
		margin: 1rem 0 0;
	}
	legend {
		width: 100%;
		border-top: 1px solid var(--line);
		padding: 1rem 0 0.25rem;
		font: 600 0.875rem var(--sans);
	}
	.bodies {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: 0.5rem;
	}
</style>
