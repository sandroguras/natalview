// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface PageState {
			/** The reading view is open (set by shallow routing, so Back closes it). */
			reading?: boolean;
			/** The question view's own history entry (Back closes it): a number per opening, so an entry left over
			 * from before a reload is never taken for the current one. */
			question?: number;
			/** The "Your 2027" view's own history entry, the same way. */
			year?: number;
		}
	}
}

export {};
