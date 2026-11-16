<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import Footer from '$lib/ui/Footer.svelte';
	import SiteHeader from '$lib/ui/SiteHeader.svelte';
	const msg = $derived(i18n.m);
</script>

<SiteHeader page="big-three" />
<main><h1>{msg.bigThree.titleBefore} <i>{msg.bigThree.titleAccent}</i></h1></main>
<Footer />
