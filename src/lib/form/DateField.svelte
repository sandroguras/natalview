<script lang="ts">
	// One text field typed as DD.MM.YYYY: fast from the keyboard, dots appear on their own, and the date
	// is echoed in words underneath ("23 August 1979") so day and month can never be swapped unnoticed.
	import { formatDateText, maskDateInput, parseDateText, todayIso } from '$lib/time/dates';

	let { value = $bindable(), onchange }: { value: string; onchange?: () => void } = $props();

	const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

	let text = $state(formatDateText(value));
	let lastEmitted = value;

	// A date set from outside (a share link, "Edit details") refills the field.
	$effect(() => {
		const v = value;
		if (v === lastEmitted) return;
		lastEmitted = v;
		text = formatDateText(v);
	});

	const parsed = $derived(parseDateText(text, todayIso()));
	const words = $derived.by(() => {
		if (!parsed || parsed === 'invalid') return '';
		const [y, m, d] = parsed.split('-').map(Number);
		return `${d} ${MONTHS[m - 1]} ${y}`;
	});

	function input(e: Event & { currentTarget: HTMLInputElement }) {
		const deleting = e instanceof InputEvent && e.inputType.startsWith('delete');
		text = maskDateInput(e.currentTarget.value, deleting);
		e.currentTarget.value = text;
		const next = parsed && parsed !== 'invalid' ? parsed : '';
		if (next === value) return;
		lastEmitted = next;
		value = next;
		onchange?.();
	}
</script>

<div class="field">
	<label for="date">Date <span class="fmt">DD.MM.YYYY</span></label>
	<input
		id="date"
		inputmode="numeric"
		autocomplete="off"
		placeholder="DD.MM.YYYY"
		maxlength="10"
		value={text}
		oninput={input}
		aria-describedby="date-echo"
		aria-invalid={parsed === 'invalid'}
	/>
	<p id="date-echo" class="echo" class:err={parsed === 'invalid'} aria-live="polite">
		{#if parsed === 'invalid'}No such date{:else if words}{words}{:else}&nbsp;{/if}
	</p>
</div>

<style>
	.field { min-width: 0; }
	label { display: block; font-size: 0.6875rem; font-weight: 600; letter-spacing: 0.11em; text-transform: uppercase; color: var(--dim); margin: 0 0 0.375rem; }
	.fmt { margin-left: 0.25rem; font-weight: 400; letter-spacing: 0.04em; color: var(--faint); }
	input { width: 100%; background: transparent; border: 0; border-bottom: 1px solid var(--line); color: var(--ink); font: 500 0.9375rem 'IBM Plex Mono', monospace; padding: 0.4375rem 0; outline: 0; border-radius: 0; }
	input::placeholder { color: var(--faint); }
	input:focus { border-color: var(--metal); }
	.echo { margin: 0.3125rem 0 0; min-height: 1.1em; font-size: 0.75rem; color: var(--dim); }
	.echo.err { color: var(--hard); }
</style>
