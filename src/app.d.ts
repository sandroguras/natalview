// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface Locals {
			/**
			 * Who is signed in, or null. Filled by hooks.server.ts only on /api/people (and /api/auth/, which the hook
			 * answers itself); no other route may read it. `email` is null for an account made without one.
			 */
			user: { id: string; email: string | null } | null;
			/**
			 * Set while Better Auth answers a request for a code, when mailing the code failed: Better Auth still answers
			 * success, so the hook answers 503 instead.
			 */
			mailFailed?: boolean;
		}
		interface PageState {
			/** The reading view is open (set by shallow routing, so Back closes it). */
			reading?: boolean;
		}
	}
}

export {};
