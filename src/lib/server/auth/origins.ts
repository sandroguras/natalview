// Which pages may call the account and billing routes. No $env or $app imports: auth.ts and billing's handle.ts both
// read it.

/**
 * In local development: the dev server on any port of localhost (a second copy runs on another port). Better Auth
 * reads this pattern itself; isTrustedOrigin reads it for billing, so both take the same origins.
 */
export const DEV_ORIGINS = 'http://localhost:*';

const LOCAL_DEV = /^http:\/\/localhost:\d{1,5}$/;

/** Whether a request's origin (as `URL.origin` gives it) is one of `trusted`: exactly, or a localhost port for DEV_ORIGINS. */
export function isTrustedOrigin(trusted: readonly string[], origin: string): boolean {
	return trusted.some((t) => t === origin || (t === DEV_ORIGINS && LOCAL_DEV.test(origin)));
}
