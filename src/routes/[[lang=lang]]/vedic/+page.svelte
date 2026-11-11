<script lang="ts">
	import HomeTabs from '$lib/form/HomeTabs.svelte';
	import Footer from '$lib/ui/Footer.svelte';
	import SiteHeader from '$lib/ui/SiteHeader.svelte';
</script>

<SiteHeader page="vedic" />

<main>
	<HomeTabs page="vedic" />
</main>

<Footer />

<style>
	/* A placeholder until the Vedic page is built: the switch sits where the home page's form card starts. */
	main { width: 100%; max-width: 30rem; margin: 0 auto; padding: 1.875rem 1.75rem 1.625rem; }
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		main { padding: 1.75rem 2.125rem 1.25rem; }
	}
</style>
