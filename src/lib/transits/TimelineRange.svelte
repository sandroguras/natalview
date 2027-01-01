<script lang="ts">
	/**
	 * The site's own slider, the same in every browser and theme: a hairline track, gold up to the thumb. A bare native
	 * range input, so the arrow keys, Home and End work as usual and it stays a direct child of the caller's layout.
	 */
	interface Props {
		min: number;
		max: number;
		step?: number;
		value: number;
		/** Accessible name. */
		label: string;
		/** The value as read out: a date rather than a bare number. */
		valueText: string;
		oninput: (value: number) => void;
		/** Extra keys, on top of the native ones. */
		onkeydown?: (e: KeyboardEvent) => void;
	}
	let { min, max, step = 1, value, label, valueText, oninput, onkeydown }: Props = $props();

	const fill = $derived(max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0);
</script>

<input
	type="range"
	{min}
	{max}
	{step}
	{value}
	aria-label={label}
	aria-valuetext={valueText}
	style:--fill="{fill}%"
	oninput={(e) => oninput(e.currentTarget.valueAsNumber)}
	{onkeydown}
/>

<style>
	input {
		-webkit-appearance: none;
		appearance: none;
		display: block;
		width: 100%;
		min-width: 0;
		height: 2.75rem;
		margin: 0;
		background: transparent;
		cursor: pointer;
	}
	/* Right to left, the thumb starts on the right, so the gold does too. Firefox turns its own progress bar. */
	input:dir(rtl) {
		--fill-from: 100%;
	}
	input::-webkit-slider-runnable-track {
		height: 0.25rem;
		border-radius: 0.125rem;
		background:
			linear-gradient(var(--metal), var(--metal)) var(--fill-from, 0%) 0 / var(--fill, 0%) 100% no-repeat,
			var(--line);
	}
	input::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: 1.125rem;
		height: 1.125rem;
		margin-top: -0.4375rem;
		border-radius: 50%;
		background: var(--metal);
		border: 2px solid var(--range-surface, var(--bg));
		box-shadow: 0 0 0 1px var(--metal);
	}
	input::-moz-range-track {
		height: 0.25rem;
		border-radius: 0.125rem;
		background: var(--line);
	}
	input::-moz-range-progress {
		height: 0.25rem;
		border-radius: 0.125rem;
		background: var(--metal);
	}
	input::-moz-range-thumb {
		width: 1.125rem;
		height: 1.125rem;
		border-radius: 50%;
		background: var(--metal);
		border: 2px solid var(--range-surface, var(--bg));
		box-shadow: 0 0 0 1px var(--metal);
	}
	input:focus-visible {
		outline: none;
	}
	input:focus-visible::-webkit-slider-thumb {
		box-shadow:
			0 0 0 1px var(--metal),
			0 0 0 0.3125rem color-mix(in srgb, var(--metal) 30%, transparent);
	}
	input:focus-visible::-moz-range-thumb {
		box-shadow:
			0 0 0 1px var(--metal),
			0 0 0 0.3125rem color-mix(in srgb, var(--metal) 30%, transparent);
	}
</style>
