// The map's own code is big (the map library and its worker, about 450 KB over the wire) and is only loaded when the
// Map page draws. Fetching it ahead from the other pages, while they sit idle, makes the Map pill open the map as fast
// as a second visit does: the files are then in the browser's cache. Never on a data-saving or slow connection.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

let started = false;

/** Whether the connection asks to spare data (Data Saver, or a 2G/3G link), where browsers tell. */
function spareData(): boolean {
	const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
	return !!c && (!!c.saveData || /(^|-)[23]g$/.test(c.effectiveType ?? ''));
}

/** Fetches the map's code into the browser's cache, once per page. */
export function warmMap(): void {
	if (started || spareData()) return;
	started = true;
	// The library and the tile reader: the same files the Map page imports, so it finds them cached.
	void import('maplibre-gl').catch(() => {});
	void import('pmtiles').catch(() => {});
	// The worker is started from its address, not imported: a low-priority fetch puts it in the cache.
	void fetch(workerUrl, { priority: 'low' } as RequestInit).catch(() => {});
}

/** An attachment for a link to the Map page: fetches the map's code when the pointer, a finger or the keyboard reaches it. */
export function warmMapLink(node: HTMLAnchorElement): () => void {
	const events = ['pointerenter', 'pointerdown', 'focus'] as const;
	for (const e of events) node.addEventListener(e, warmMap, { passive: true });
	return () => {
		for (const e of events) node.removeEventListener(e, warmMap);
	};
}
