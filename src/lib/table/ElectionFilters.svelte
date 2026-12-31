<script lang="ts">
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { PLANETS, type Condition, type Planet } from '$lib/astro/electionTypes';
	import { ASPECT_GLYPHS, ASPECT_TONE, BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import type { AspectType } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	interface Props {
		/** One to eight conditions. Every edit assigns a new array. */
		conditions: Condition[];
		/** Birthplace latitude in degrees. */
		latitude: number;
	}
	let { conditions = $bindable(), latitude }: Props = $props();

	type Kind = Condition['kind'];
	const MAX_CONDITIONS = 8;
	const MAX_HOUSE_LATITUDE = 60;
	const DEFAULT_ORB = 3;
	const KINDS: readonly Kind[] = ['sign', 'aspect', 'motion', 'phase', 'horizon', 'house'];
	/** The Sun and the Moon are never retrograde. */
	const MOVERS: readonly Planet[] = PLANETS.filter((p) => p !== 'sun' && p !== 'moon');
	const HOUSES = Array.from({ length: 12 }, (_, i) => i + 1);
	const ASPECTS: readonly { angle: number; type: AspectType }[] = [
		{ angle: 0, type: 'conjunction' },
		{ angle: 60, type: 'sextile' },
		{ angle: 90, type: 'square' },
		{ angle: 120, type: 'trine' },
		{ angle: 180, type: 'opposition' }
	];

	const uid = $props.id();
	const m = $derived(i18n.m);
	const blocked = $derived(Math.abs(latitude) > MAX_HOUSE_LATITUDE);

	/** Row keys, kept apart from the conditions: an edit replaces the condition but must not remount its row. */
	let ids = $state.raw<number[]>([]);
	let lastId = 0;
	const rows = $derived.by(() => {
		const low = Math.min(0, ...ids);
		return conditions.map((condition, i) => ({ condition, key: ids[i] ?? low - 1 - i }));
	});
	let list = $state<HTMLOListElement>();

	const typeOf = (angle: number): AspectType => ASPECTS.find((a) => a.angle === angle)?.type ?? 'conjunction';
	/** Aspect names are lower case in the messages; in a list of choices they start with a capital. */
	const capital = (text: string) => text.charAt(0).toLocaleUpperCase(LOCALE_INFO[i18n.locale].intl) + text.slice(1);

	function fresh(kind: Kind, body: Planet): Condition {
		switch (kind) {
			case 'sign':
				return { kind, body, sign: 0 };
			case 'aspect':
				return { kind, body, other: body === 'sun' ? 'moon' : 'sun', angle: 0, orb: DEFAULT_ORB };
			case 'motion':
				return { kind, body: MOVERS.includes(body) ? body : 'mercury', retro: false };
			case 'phase':
				return { kind, waxing: true };
			case 'horizon':
				return { kind, body, above: true };
			case 'house':
				return { kind, body, house: 1 };
		}
	}

	function edit(index: number, change: (c: Condition) => Condition) {
		conditions = conditions.map((c, i) => (i === index ? change(c) : c));
	}
	function setKind(index: number, value: string) {
		const kind = KINDS.find((k) => k === value);
		if (kind) edit(index, (c) => fresh(kind, c.kind === 'phase' ? 'moon' : c.body));
	}
	const setBody = (index: number, body: Planet) => edit(index, (c) => (c.kind === 'phase' ? c : { ...c, body }));
	const setOther = (index: number, other: Planet) => edit(index, (c) => (c.kind === 'aspect' ? { ...c, other } : c));
	const setSign = (index: number, sign: number) => edit(index, (c) => (c.kind === 'sign' ? { ...c, sign } : c));
	const setAngle = (index: number, angle: number) => edit(index, (c) => (c.kind === 'aspect' ? { ...c, angle } : c));
	const setHouse = (index: number, house: number) => edit(index, (c) => (c.kind === 'house' ? { ...c, house } : c));
	/** An orb out of range stays in the field, where native validation stops the parent form. */
	function setOrb(index: number, field: HTMLInputElement) {
		const orb = field.valueAsNumber;
		if (!field.validity.valid || !Number.isFinite(orb)) return;
		edit(index, (c) => (c.kind === 'aspect' ? { ...c, orb } : c));
	}
	function setSide(index: number, first: boolean) {
		edit(index, (c) => {
			if (c.kind === 'motion') return { ...c, retro: first };
			if (c.kind === 'phase') return { ...c, waxing: first };
			if (c.kind === 'horizon') return { ...c, above: first };
			return c;
		});
	}
	/** The kinds with two answers share one field. */
	function sideOf(c: Condition): { first: boolean; names: [string, string] } | null {
		if (c.kind === 'motion') return { first: c.retro, names: [m.election.retro, m.election.direct] };
		if (c.kind === 'phase') return { first: c.waxing, names: [m.election.waxing, m.election.waning] };
		if (c.kind === 'horizon') return { first: c.above, names: [m.election.above, m.election.below] };
		return null;
	}

	async function focusRow(index: number) {
		await tick();
		list?.querySelectorAll<HTMLSelectElement>('select.kind')[index]?.focus();
	}
	function add() {
		if (conditions.length >= MAX_CONDITIONS) return;
		const used = conditions.flatMap((c) => (c.kind === 'sign' ? [c.body] : []));
		const body = PLANETS.find((p) => !used.includes(p)) ?? 'sun';
		ids = [...rows.map((r) => r.key), ++lastId];
		conditions = [...conditions, fresh('sign', body)];
		void focusRow(conditions.length - 1);
	}
	function remove(index: number) {
		if (conditions.length <= 1) return;
		ids = rows.map((r) => r.key).filter((_, i) => i !== index);
		conditions = conditions.filter((_, i) => i !== index);
		void focusRow(Math.min(index, conditions.length - 1));
	}

	const validity =
		(message: string): Attachment<HTMLSelectElement> =>
		(node) =>
			node.setCustomValidity(message);
</script>

{#snippet planets(
	label: string,
	value: Planet,
	choices: readonly Planet[],
	taken: Planet | null,
	pick: (planet: Planet) => void
)}
	<label>
		<span class="name">{label}</span>
		<span class="pick">
			<span class="sym neut" aria-hidden="true">{BODY_GLYPHS[value].glyph}</span>
			<select
				{value}
				onchange={(e) => {
					const next = e.currentTarget.value;
					const planet = PLANETS.find((p) => p === next);
					if (planet) pick(planet);
				}}
			>
				{#each choices as p (p)}
					<option value={p} disabled={p === taken}>{m.bodies[p]}</option>
				{/each}
			</select>
		</span>
	</label>
{/snippet}

<div class="filters">
	<ol bind:this={list}>
		{#each rows as { condition: c, key }, i (key)}
			{@const title = `${m.election.condition} ${i + 1}`}
			{@const side = sideOf(c)}
			{@const refused = blocked && c.kind === 'house'}
			<li>
				<div class="row" role="group" aria-label={title}>
					<label>
						<span class="name">{title}</span>
						<select
							class="kind"
							value={c.kind}
							aria-describedby={blocked ? `${uid}-limit` : undefined}
							aria-invalid={refused || undefined}
							onchange={(e) => setKind(i, e.currentTarget.value)}
							{@attach validity(refused ? m.election.limit : '')}
						>
							{#each KINDS as kind (kind)}
								<option value={kind} disabled={blocked && kind === 'house'}>{m.election[kind]}</option>
							{/each}
						</select>
					</label>
					<!-- A new kind brings new fields, so no list keeps a choice the kind doesn't offer. -->
					{#key c.kind}
						<div class="fields">
							{#if c.kind !== 'phase'}
								{@render planets(
									m.election.body,
									c.body,
									c.kind === 'motion' ? MOVERS : PLANETS,
									c.kind === 'aspect' ? c.other : null,
									(planet) => setBody(i, planet)
								)}
							{/if}
							{#if c.kind === 'sign'}
								<label>
									<span class="name">{m.election.sign}</span>
									<span class="pick">
										<span class="sym {elementOf(c.sign)}" aria-hidden="true">
											{SIGN_GLYPHS[c.sign]}
										</span>
										<select
											value={c.sign}
											onchange={(e) => setSign(i, Number(e.currentTarget.value))}
										>
											{#each SIGN_GLYPHS as glyph, sign (glyph)}
												<option value={sign}>{m.signs[sign]}</option>
											{/each}
										</select>
									</span>
								</label>
							{:else if c.kind === 'aspect'}
								{@const type = typeOf(c.angle)}
								<label>
									<span class="name">{m.election.aspect}</span>
									<span class="pick">
										<span class="sym {ASPECT_TONE[type]}" aria-hidden="true">
											{ASPECT_GLYPHS[type]}
										</span>
										<select
											value={c.angle}
											onchange={(e) => setAngle(i, Number(e.currentTarget.value))}
										>
											{#each ASPECTS as a (a.angle)}
												<option value={a.angle}>{capital(m.aspects[a.type])} {a.angle}°</option>
											{/each}
										</select>
									</span>
								</label>
								{@render planets(m.election.other, c.other, PLANETS, c.body, (planet) =>
									setOther(i, planet)
								)}
								<label>
									<span class="name">{m.election.orb} (°)</span>
									<input
										type="number"
										inputmode="decimal"
										min="0.1"
										max="10"
										step="0.1"
										required
										value={c.orb}
										oninput={(e) => setOrb(i, e.currentTarget)}
									/>
								</label>
							{:else if c.kind === 'house'}
								<label>
									<span class="name">{m.election.house}</span>
									<select
										value={c.house}
										onchange={(e) => setHouse(i, Number(e.currentTarget.value))}
									>
										{#each HOUSES as house (house)}
											<option value={house}>{house}</option>
										{/each}
									</select>
								</label>
							{:else if side}
								<label>
									<span class="name">{m.election[c.kind]}</span>
									<select
										value={side.first ? 'first' : 'second'}
										onchange={(e) => setSide(i, e.currentTarget.value === 'first')}
									>
										<option value="first">{side.names[0]}</option>
										<option value="second">{side.names[1]}</option>
									</select>
								</label>
							{/if}
						</div>
					{/key}
					<button
						type="button"
						class="remove"
						aria-label={`${m.election.remove}: ${title}`}
						title={m.election.remove}
						disabled={conditions.length <= 1}
						onclick={() => remove(i)}
					>
						<span aria-hidden="true">×</span>
					</button>
				</div>
			</li>
		{/each}
	</ol>
	{#if blocked}
		<p id="{uid}-limit">{m.election.limit}</p>
	{/if}
	<button type="button" class="add" disabled={conditions.length >= MAX_CONDITIONS} onclick={add}>
		<span aria-hidden="true">+</span>
		{m.election.add}
	</button>
</div>

<style>
	.filters {
		container-type: inline-size;
		min-width: 0;
	}
	ol {
		display: grid;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		min-width: 0;
		padding: 0.5rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
	}
	/* Narrow: the kind and Remove share the first line, the fields go under them. */
	.row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: end;
		gap: 0.5rem;
	}
	.fields {
		display: grid;
		grid-row: 2;
		grid-column: 1 / -1;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
		align-items: end;
		gap: 0.5rem;
		min-width: 0;
	}
	label {
		display: block;
		min-width: 0;
	}
	.name {
		display: block;
		margin-bottom: 0.25rem;
		color: var(--dim);
		font: 500 0.8125rem/1.3 var(--sans);
		overflow-wrap: anywhere;
	}
	.pick {
		position: relative;
		display: block;
	}
	.pick .sym {
		position: absolute;
		top: 50%;
		left: 0.625rem;
		width: 1.25rem;
		font-size: 1.125rem;
		line-height: 1;
		text-align: center;
		transform: translateY(-50%);
		pointer-events: none;
	}
	select,
	input {
		display: block;
		width: 100%;
		min-width: 0;
		height: 2.75rem;
		margin: 0;
		padding-block: 0;
		padding-left: 0.625rem;
		color: var(--ink);
		background-color: var(--bg);
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		font: 500 1rem var(--sans);
		text-overflow: ellipsis;
	}
	input {
		padding-right: 0.625rem;
		font-variant-numeric: tabular-nums;
	}
	.pick select {
		padding-left: 2.25rem;
	}
	select[aria-invalid='true'],
	input:invalid {
		border-color: var(--hard);
	}
	button {
		min-width: 2.75rem;
		min-height: 2.75rem;
		color: var(--metal);
		background: transparent;
		border: 1px solid var(--line);
	}
	button:hover:not(:disabled) {
		background: var(--glow);
		border-color: var(--metal);
	}
	button:hover {
		transform: none;
	}
	button:disabled {
		opacity: 0.55;
		cursor: default;
	}
	.remove {
		grid-row: 1;
		grid-column: 2;
		padding: 0;
		font-size: 1.25rem;
		line-height: 1;
	}
	.add {
		max-width: 100%;
		margin-top: 0.5rem;
		padding: 0.25rem 0.875rem;
		overflow-wrap: anywhere;
	}
	:is(select, input, button):focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	p {
		margin: 0.5rem 0 0;
		color: var(--dim);
		font-size: 0.875rem;
	}
	/* Wide: one line per condition. */
	@container (min-width: 52rem) {
		.row {
			grid-template-columns: minmax(0, 12rem) minmax(0, 1fr) auto;
		}
		.fields {
			grid-row: 1;
			grid-column: 2;
		}
		.remove {
			grid-column: 3;
		}
	}
</style>
