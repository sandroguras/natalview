// Better Auth's settings, with everything that depends on the environment passed in. No $env or $app imports here,
// so Better Auth's CLI can load this file (through scripts/auth-config.ts) to write the schema.
import type { BetterAuthOptions } from 'better-auth';
import { APIError } from 'better-auth/api';
import { emailOTP } from 'better-auth/plugins/email-otp';
import type { Kysely } from 'kysely';
import type { Database } from '../db/types';

export interface AuthDeps {
	db: Kysely<Database>;
	/** Signs sessions and cookies. At least 32 characters. */
	secret: string;
	/** The site's own address; left out, Better Auth takes it from each request. */
	baseURL?: string;
	/** The origins whose pages may call the auth routes, besides the base URL's own: exact, or in dev DEV_ORIGINS (see origins.ts). */
	trustedOrigins: string[];
	/** Both Google values, or nothing: then there is no Google sign-in. */
	google?: { clientId: string; clientSecret: string };
	/** Mails a sign-in code to an address. */
	sendCode: (to: string, code: string) => Promise<void>;
	/** Runs before a user is deleted (cancels their plan). A failure stops the deletion: the account stays. */
	beforeDeleteUser?: (user: { id: string }) => Promise<void>;
}

/**
 * The email code plugin's routes other than sending and using a sign-in code. The site has no passwords and no other
 * code flows: reset codes would mint a password, and the other kinds of code only go to existing accounts, so their
 * timing would tell whether an address has one. Better Auth's router answers these with 404.
 */
const UNUSED_CODE_ROUTES = [
	'/email-otp/check-verification-otp',
	'/email-otp/verify-email',
	'/email-otp/request-password-reset',
	'/forget-password/email-otp',
	'/email-otp/reset-password',
	'/email-otp/request-email-change',
	'/email-otp/change-email'
];

/** Sign-in with a 6-digit code by email, or with Google when it is set up. No passwords. */
export function authOptions(deps: AuthDeps) {
	return {
		secret: deps.secret,
		baseURL: deps.baseURL,
		database: { db: deps.db, type: 'postgres' },
		emailAndPassword: { enabled: false },
		socialProviders: deps.google
			? { google: { clientId: deps.google.clientId, clientSecret: deps.google.clientSecret } }
			: {},
		user: {
			deleteUser: {
				enabled: true,
				beforeDelete: async (user) => {
					try {
						await deps.beforeDeleteUser?.(user);
					} catch (e) {
						// The kind of failure only. APIError, not the raw error: the client gets a normal error answer, and the
						// account stays (the user row is deleted only after this returns).
						console.error('account deletion stopped', (e as { code?: string }).code ?? (e as Error).name);
						throw new APIError('INTERNAL_SERVER_ERROR', { message: 'Could not end the plan, so the account was kept' });
					}
				}
			}
		},
		account: { encryptOAuthTokens: true },
		disabledPaths: UNUSED_CODE_ROUTES,
		// Kept in the database: a Vercel function's memory lasts one instance, so it can't count across requests.
		// Each count is a row keyed by the visitor's IP address. Every page asks for the session once, signed in or
		// not, so that read is not counted: a visitor who never signs in leaves no IP address in the database.
		rateLimit: {
			enabled: true,
			storage: 'database',
			customRules: { '/email-otp/send-verification-otp': { window: 60, max: 3 }, '/get-session': false }
		},
		// Vercel sets x-real-ip to the visitor's address; x-forwarded-for is the fallback elsewhere.
		advanced: { ipAddress: { ipAddressHeaders: ['x-real-ip', 'x-forwarded-for'] } },
		trustedOrigins: deps.trustedOrigins,
		plugins: [
			emailOTP({
				otpLength: 6,
				expiresIn: 600,
				allowedAttempts: 3,
				storeOTP: 'hashed',
				sendVerificationOTP: async ({ email, otp, type }) => {
					// Only sign-in codes are ever mailed (see UNUSED_CODE_ROUTES).
					if (type === 'sign-in') await deps.sendCode(email, otp);
				}
			})
		]
	} satisfies BetterAuthOptions;
}
