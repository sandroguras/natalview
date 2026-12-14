<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { onMount } from 'svelte';
	import { accessibleName } from './accessibleName';
	import { applyTheme, nextTheme, type Theme } from './theme';
	import { track } from '$lib/analytics';

	let theme = $state<Theme>('dark');
	onMount(() => {
		theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
	});

	function toggle() {
		theme = nextTheme(theme);
		applyTheme(theme);
		track('theme_toggle', { theme });
	}
	const m = $derived(i18n.m);
	const name = $derived(accessibleName(theme === 'dark' ? m.header.light : m.header.dark, m.header.themeToggle));
</script>

<button class="mode" onclick={toggle} aria-label={name}>
	{#if theme === 'dark'}
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.6"
			stroke-linecap="round"
			aria-hidden="true"
		>
			<circle cx="12" cy="12" r="4.2" /><path
				d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"
			/>
		</svg>
		<span>{m.header.light}</span>
	{:else}
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.6"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z" />
		</svg>
		<span>{m.header.dark}</span>
	{/if}
</button>

<style>
	.mode {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		background: transparent;
		border: 1px solid var(--line);
		color: var(--ink);
		border-radius: var(--control-radius);
		min-height: 2.25rem;
		padding: 0.375rem 0.75rem 0.375rem 0.5rem;
		font: 500 0.8125rem var(--sans);
	}
	.mode:hover {
		border-color: var(--metal);
	}
	svg {
		width: 1rem;
		height: 1rem;
		color: var(--metal);
	}
	@media (pointer: coarse) {
		.mode {
			min-height: 2.75rem;
			padding: 0 0.875rem 0 0.625rem;
		}
	}
</style>
