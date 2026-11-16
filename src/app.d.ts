// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface Locals {
			/**
			 * Who is signed in, or null. Filled by hooks.server.ts only on /api/auth/, /api/account/ and /api/people;
			 * no other route may read it. `email` is null for an account made without one.
			 */
			user: { id: string; email: string | null } | null;
		}
		interface PageState {
			/** The reading view is open (set by shallow routing, so Back closes it). */
			reading?: boolean;
		}
	}
}

export {};
