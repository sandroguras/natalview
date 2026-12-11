<script lang="ts">
	// One text field typed as DD.MM.YYYY (YYYY.MM.DD in Japanese and Chinese): fast from the keyboard, dots
	// appear on their own, and the date is echoed in words underneath ("23 August 1979", "1979年8月23日")
	// so day and month can never be swapped unnoticed. A digit no real day or month could have (month 15,
	// day 35) is not taken, and the line underneath says why.
	import { dateEcho, formatDateText, maskDate, parseDateText, todayIso } from '$lib/time/dates';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { i18n } from '$lib/i18n/locale.svelte';

	let { value = $bindable(), onchange, idSuffix = '' }: { value: string; onchange?: () => void; idSuffix?: string } = $props();

	const msg = $derived(i18n.m);
	const order = $derived(LOCALE_INFO[i18n.locale].dateOrder);

	// svelte-ignore state_referenced_locally
	let text = $state(formatDateText(value, LOCALE_INFO[i18n.locale].dateOrder));
	let lastEmitted = value;
	/** The part that just refused a digit, until the next keystroke. */
	let rejected = $state<'day' | 'month' | null>(null);

	// A date set from outside (a share link, "Edit details") refills the field.
	$effect(() => {
		const v = value;
		if (v === lastEmitted) return;
		lastEmitted = v;
		text = formatDateText(v, order);
		rejected = null;
	});

	const parsed = $derived(parseDateText(text, todayIso(), order));
	const words = $derived.by(() => {
		if (!parsed || parsed === 'invalid') return '';
		return dateEcho(parsed, LOCALE_INFO[i18n.locale].intl);
	});

	function emit() {
		const next = parsed && parsed !== 'invalid' ? parsed : '';
		if (next === value) return;
		lastEmitted = next;
		value = next;
		onchange?.();
	}

	function input(e: Event & { currentTarget: HTMLInputElement }) {
		const deleting = e instanceof InputEvent && e.inputType.startsWith('delete');
		const masked = maskDate(e.currentTarget.value, order, deleting);
		text = masked.text;
		rejected = masked.rejected;
		e.currentTarget.value = text;
		emit();
	}

	// The calendar opens the browser's own date picker on an invisible date input that lies over the button:
	// a tap lands on the input itself, which is the only thing iOS Safari opens its picker for (showPicker()
	// on a hidden input does nothing there). Elsewhere the click also calls showPicker(), and the button
	// under it stays for the keyboard. What is picked is written into the text field in the language's
	// order, so typing and picking end up in the same place.
	let picker: HTMLInputElement;
	const today = todayIso();
	/** The picker starts on the date already typed, if any. */
	function prefill() {
		picker.value = parsed && parsed !== 'invalid' ? parsed : '';
	}
	function showPicker() {
		try {
			picker.showPicker();
		} catch {
			// No showPicker() (older browsers): iOS and Android open the picker for the tap anyway.
		}
	}
	function openPicker() {
		prefill();
		showPicker();
	}
	function picked() {
		if (!picker.value) return;
		text = formatDateText(picker.value, order);
		rejected = null;
		emit();
	}
</script>

<div class="field">
	<label for={`date${idSuffix}`}>{msg.form.date}</label>
	<div class="box">
		<input
			id={`date${idSuffix}`}
			inputmode="numeric"
			autocomplete="off"
			placeholder={msg.form.datePlaceholder}
			title={msg.form.dateFormatHint}
			maxlength="10"
			value={text}
			oninput={input}
			aria-describedby={`date-echo${idSuffix}`}
			aria-invalid={parsed === 'invalid'}
		/>
		<button type="button" class="cal" aria-label={msg.form.calendar} title={msg.form.calendarTitle} onclick={openPicker}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
		</button>
		<input bind:this={picker} class="native" type="date" min="1900-01-01" max={today} tabindex="-1" aria-hidden="true" onpointerdown={prefill} onclick={showPicker} onchange={picked} />
	</div>
	<p id={`date-echo${idSuffix}`} class="echo" class:err={parsed === 'invalid' || rejected} aria-live="polite">
		{#if rejected === 'month'}{msg.form.badMonth}{:else if rejected === 'day'}{msg.form.badDay}{:else if parsed === 'invalid'}{msg.form.noSuchDate}{:else if words}{words}{:else}&nbsp;{/if}
	</p>
</div>

<style>
	.field { min-width: 0; }
	label { display: block; font-size: 0.8125rem; font-weight: 600; color: var(--ink); margin: 0 0 0.375rem; }
	input { width: 100%; background: var(--panel); border: 1px solid var(--line); color: var(--ink); font: 500 0.9375rem var(--mono); padding: 0.625rem 0.75rem; outline: 0; border-radius: 0.625rem; }
	input::placeholder { color: var(--faint); }
	/* Same fixed height as the time field next to it, whose native controls make it taller. */
	input { box-sizing: border-box; height: 2.875rem; padding-right: 2.25rem; }
	input:focus { border-color: var(--metal); box-shadow: 0 0 0 3px color-mix(in srgb, var(--metal) 16%, transparent); }
	.box { position: relative; }
	/* Sits where the clock icon sits in the time field next to it. */
	.cal { position: absolute; right: 0.25rem; top: 50%; transform: translateY(-50%); display: grid; place-items: center; width: 1.75rem; height: 1.75rem; padding: 0; background: none; border: 0; border-radius: 0.25rem; color: var(--ink); cursor: pointer; }
	.cal:hover, .box:has(.native:hover) .cal { color: var(--metal); transform: translateY(-50%); }
	.cal svg { width: 1.125rem; height: 1.125rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
	/* The real date input: invisible, exactly over the button so it receives the tap, never focused by Tab. */
	.native { position: absolute; right: 0.25rem; top: 50%; transform: translateY(-50%); width: 1.75rem; height: 1.75rem; min-height: 0; padding: 0; border: 0; opacity: 0; -webkit-appearance: none; appearance: none; cursor: pointer; }
	.echo { margin: 0.3125rem 0 0; min-height: 1.1em; font-size: 0.75rem; color: var(--dim); }
	.echo.err { color: var(--hard); }
	/* Touch: same height as the time field, 16px text, and a 44px calendar button. */
	@media (pointer: coarse) {
		input { font: 500 1rem var(--sans); padding-inline: 0.5rem 2.375rem; }
		.cal { width: 2.75rem; height: 2.75rem; right: 0; }
		.native { right: 0; width: 2.75rem; height: 2.75rem; }
	}
	@container (max-width: 18.5rem) { input:not(.native) { padding-inline: 0.375rem 1.875rem; font-family: var(--sans); letter-spacing: -0.05em; } .cal, .native { right: -0.25rem; } }
</style>
