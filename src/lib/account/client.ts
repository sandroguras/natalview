import { createAuthClient } from 'better-auth/svelte';
import { emailOTPClient } from 'better-auth/client/plugins';
import { i18n } from '$lib/i18n/locale.svelte';

/** The browser's side of the account: the language goes along on every call, so the sign-in mail comes in it. */
export const authClient = createAuthClient({
	plugins: [emailOTPClient()],
	fetchOptions: {
		onRequest: (ctx) => {
			const headers = new Headers(ctx.headers);
			headers.set('x-natal-lang', i18n.locale);
			return { ...ctx, headers };
		}
	}
});
