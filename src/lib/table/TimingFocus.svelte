<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';

	type Focus = 'all' | 'bands' | 'tunnel' | 'wheel';

	/** Chooses the prominent pane of the timing workspace. The page keeps the choice; panes that are absent get no button. */
	interface Props {
		value: Focus;
		bands: boolean;
		tunnel: boolean;
		choose: (value: Focus) => void;
	}
	let { value, bands, tunnel, choose }: Props = $props();

	const ALL: readonly Focus[] = ['all', 'bands', 'tunnel', 'wheel'];
	const id = $props.id();
	const m = $derived(i18n.m);
	const shown = $derived(ALL.filter((key) => (key !== 'bands' || bands) && (key !== 'tunnel' || tunnel)));
	/** The one button in the tab order: the chosen pane, or the first when the chosen pane has no button. */
	const stop = $derived(Math.max(0, shown.indexOf(value)));

	function onkeydown(e: KeyboardEvent, i: number) {
		if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
		const n = shown.length;
		let next: number;
		if (e.key === 'ArrowRight') next = (i + 1) % n;
		else if (e.key === 'ArrowLeft') next = (i - 1 + n) % n;
		else if (e.key === 'Home') next = 0;
		else if (e.key === 'End') next = n - 1;
		else return;
		e.preventDefault();
		const key = shown[next];
		document.getElementById(`${id}-${key}`)?.focus();
		choose(key);
	}
</script>

<div class="timing-focus">
	<div class="group" role="group" aria-label={m.timingFocus.title}>
		{#each shown as key, i (key)}
			<button
				type="button"
				id="{id}-{key}"
				aria-label={m.timingFocus[key]}
				aria-pressed={value === key}
				title={m.timingFocus[key]}
				tabindex={i === stop ? 0 : -1}
				onclick={() => choose(key)}
				onkeydown={(e) => onkeydown(e, i)}
			>
				<svg viewBox="0 0 20 20" aria-hidden="true">
					{#if key === 'all'}
						<rect x="2.5" y="3" width="15" height="14" rx="2" />
						<path d="M2.5 9h15M10 9v8" />
					{:else if key === 'bands'}
						<path d="M2.5 5h9M8 10h9.5M4.5 15h8" />
						<path d="M14.5 2.5v15" stroke-dasharray="1.5 2" />
					{:else if key === 'tunnel'}
						<rect x="2.5" y="2.5" width="15" height="15" rx="1.5" />
						<rect x="7.5" y="7.5" width="5" height="5" rx="0.5" />
						<path d="m3 3 4.5 4.5M17 3l-4.5 4.5M3 17l4.5-4.5M17 17l-4.5-4.5" />
					{:else}
						<circle cx="10" cy="10" r="7.5" />
						<circle cx="10" cy="10" r="4" />
						<!-- Twelve sign divisions between the two rings. -->
						{#each { length: 12 }, sign (sign)}
							<path d="M10 2.5V6" transform="rotate({sign * 30} 10 10)" />
						{/each}
					{/if}
				</svg>
				<span>{m.timingFocus[key]}</span>
			</button>
		{/each}
	</div>
</div>

<style>
	/* The full-width wrapper is what the container query measures; the group inside takes the width of its buttons. */
	.timing-focus {
		container-type: inline-size;
		width: 100%;
		min-width: 0;
	}
	.group {
		display: flex;
		width: fit-content;
		max-width: 100%;
		margin-inline: auto;
		padding: 1px;
		box-sizing: border-box;
		gap: 0.125rem;
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
		background: var(--panel);
	}
	button {
		display: inline-flex;
		flex: 0 1 auto;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0 0.75rem;
		box-sizing: border-box;
		color: var(--dim);
		background: transparent;
		border: 1px solid transparent;
		font: 500 0.875rem/1.2 var(--sans);
	}
	button:hover {
		color: var(--ink);
		transform: none;
	}
	button[aria-pressed='true'] {
		color: var(--metal);
		background: var(--glow);
		border-color: var(--metal);
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	svg {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	span {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	@container (max-width: 34rem) {
		button {
			padding: 0;
		}
		span {
			display: none;
		}
	}
</style>
