<script lang="ts">
	/**
	 * The arrow inside an "earlier" or "later" button. The same drawn chevron as the page's "to the table" button, so it
	 * sits in the middle of its box (a ‹ glyph sits low). The button carries the accessible name.
	 */
	let { to }: { to: 'earlier' | 'later' } = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true">
	<path
		d={to === 'earlier' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'}
		fill="none"
		stroke="currentColor"
		stroke-width="1.8"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
</svg>

<style>
	svg {
		display: block;
		width: 1.125rem;
		height: 1.125rem;
	}
	svg:dir(rtl) {
		transform: scaleX(-1);
	}
</style>
