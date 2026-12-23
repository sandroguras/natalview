<script lang="ts">
	// Natural Earth from the site's own basemap.pmtiles (zoom zero), orthographic
	// projection centred at 20° E, 25° N, simplified to one unit in this viewBox.
	import globe from './globe.json';
</script>

<svg viewBox="0 0 1000 1000" aria-hidden="true">
	<circle cx="500" cy="500" r="460" fill="var(--sea)" />
	<path d={globe.land} fill="var(--land)" fill-rule="evenodd" />
	<path d={globe.lakes} fill="var(--sea)" />
	<path d={globe.borders} stroke="var(--edge)" fill="none" />
	<circle cx="500" cy="500" r="460" stroke="var(--edge)" stroke-width="2" fill="none" />
</svg>

<style>
	svg {
		--sea: #13101f;
		--land: #26213a;
		--edge: #4a4260;
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		background: #060509;
		z-index: 1;
		pointer-events: none;
	}
	:global(:root[data-theme='light']) svg {
		--sea: #f6f0e3;
		--land: #ddd0b6;
		--edge: #bba98a;
		background: #e4d8bf;
	}
</style>
