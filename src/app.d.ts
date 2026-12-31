import type { ExplorerView } from '$lib/table/explorerView';

// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface PageState {
			/** The reading view is open (set by shallow routing, so Back closes it). */
			reading?: boolean;
			/** The question view's own history entry (Back closes it): a number per opening, so an entry left over
			 * from before a reload is never taken for the current one. */
			question?: number;
			/** How the Time Explorer looked when it was left, kept while the timing and dashboard pages are open. Never
			 * chart data or a time. */
			explorerView?: ExplorerView;
			/** Marks a calculator visit that came from the timing or dashboard page: a random token, never the birth or
			 * the selected minute. They stay in memory (src/lib/table/calculatorReturn.ts). */
			calculatorTrip?: string;
		}
	}
}

export {};
