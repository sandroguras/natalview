// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	/** When the site was built, as an ISO time (vite.config.ts). */
	const __BUILT__: string;
	namespace App {
		interface Locals {
			/** The page shows the build's copy of the articles, because the store did not answer. */
			standIn?: boolean;
		}
		interface PageState {
			/** The reading view is open (set by shallow routing, so Back closes it). */
			reading?: boolean;
			/** The question view's own history entry (Back closes it): a number per opening, so an entry left over
			 * from before a reload is never taken for the current one. */
			question?: number;
		}
	}
}

export {};
