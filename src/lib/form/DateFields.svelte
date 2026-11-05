<script lang="ts">
	// Day / Month / Year as separate fields: the browser's date picker follows the system locale
	// (month/day/year in the US), which is easy to misread. Month names remove the ambiguity.
	import { composeDate, splitDate } from '$lib/time/dates';

	let { value = $bindable(), onchange }: { value: string; onchange?: () => void } = $props();

	const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

	const initial = splitDate(value);
	let day = $state(initial?.day ?? '');
	let month = $state(initial?.month ?? '');
	let year = $state(initial?.year ?? '');
	let lastEmitted = value;

	// A date set from outside (a share link, "Edit details") refills the fields.
	$effect(() => {
		const v = value;
		if (v === lastEmitted) return;
		lastEmitted = v;
		const s = splitDate(v);
		if (s) ({ day, month, year } = s);
		else if (v === '') day = month = year = '';
	});

	function update() {
		const next = composeDate(day, month, year) ?? '';
		if (next === value) return;
		lastEmitted = next;
		value = next;
		onchange?.();
	}

	const impossible = $derived(day !== '' && month !== '' && /^\d{4}$/.test(year) && composeDate(day, month, year) === null);
</script>

<fieldset class="date">
	<legend>Date of birth</legend>
	<div class="row">
		<label class="part day">
			<span>Day</span>
			<input id="date-day" inputmode="numeric" autocomplete="bday-day" maxlength="2" placeholder="DD" bind:value={day} oninput={update} />
		</label>
		<label class="part month">
			<span>Month</span>
			<select id="date-month" autocomplete="bday-month" bind:value={month} onchange={update} class:empty={month === ''}>
				<option value="" disabled>Month</option>
				{#each MONTHS as name, i}<option value={String(i + 1)}>{name}</option>{/each}
			</select>
		</label>
		<label class="part year">
			<span>Year</span>
			<input id="date-year" inputmode="numeric" autocomplete="bday-year" maxlength="4" placeholder="YYYY" bind:value={year} oninput={update} />
		</label>
	</div>
	{#if impossible}<p class="err" role="alert">There is no {day} {MONTHS[Number(month) - 1]} {year}.</p>{/if}
</fieldset>

<style>
	fieldset { border: 0; margin: 0 0 0.875rem; padding: 0; min-width: 0; }
	legend { padding: 0; font-size: 0.6875rem; font-weight: 600; letter-spacing: 0.11em; text-transform: uppercase; color: var(--dim); margin: 0 0 0.375rem; }
	.row { display: grid; grid-template-columns: 4.25rem minmax(0, 1fr) 5.5rem; gap: 0.75rem; }
	.part { display: grid; gap: 0.125rem; }
	.part span { font-size: 0.6875rem; color: var(--faint); }
	input, select { width: 100%; background: transparent; border: 0; border-bottom: 1px solid var(--line); color: var(--ink); font: 500 0.9375rem 'IBM Plex Mono', monospace; padding: 0.4375rem 0; outline: 0; border-radius: 0; }
	select { background-color: var(--bg); font-family: 'Instrument Sans', sans-serif; }
	select.empty { color: var(--faint); }
	input::placeholder { color: var(--faint); }
	input:focus, select:focus { border-color: var(--metal); }
	.err { color: var(--hard); font-size: 0.75rem; margin: 0.375rem 0 0; }
</style>
