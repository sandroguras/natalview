// Better Auth's settings, with everything that depends on the environment passed in. No $env or $app imports here,
// so Better Auth's CLI can load this file (through scripts/auth-config.ts) to write the schema.
import type { BetterAuthOptions } from 'better-auth';
import { emailOTP } from 'better-auth/plugins/email-otp';
import type { Kysely } from 'kysely';
import type { Database } from '../db/types';

export interface AuthDeps {
	db: Kysely<Database>;
	/** Signs sessions and cookies. At least 32 characters. */
	secret: string;
	/** The site's own address; left out, Better Auth takes it from each request. */
	baseURL?: string;
	/** Both Google values, or nothing: then there is no Google sign-in. */
	google?: { clientId: string; clientSecret: string };
	/** Mails a sign-in code to an address. */
	sendCode: (to: string, code: string) => Promise<void>;
}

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
		user: { deleteUser: { enabled: true } },
		// Kept in the database: a Vercel function's memory lasts one instance, so it can't count across requests.
		rateLimit: {
			enabled: true,
			storage: 'database',
			customRules: { '/email-otp/send-verification-otp': { window: 60, max: 3 } }
		},
		trustedOrigins: ['https://natalview.com', 'https://*-sandroguras.vercel.app', 'http://localhost:5173'],
		plugins: [
			emailOTP({
				otpLength: 6,
				expiresIn: 600,
				allowedAttempts: 3,
				sendVerificationOTP: ({ email, otp }) => deps.sendCode(email, otp)
			})
		]
	} satisfies BetterAuthOptions;
}
