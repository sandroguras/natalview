// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface PageState {
			/** The reading view is open (set by shallow routing, so Back closes it). */
			reading?: boolean;
		}
	}
}

export {};
