// The errors that mean "this server isn't set up for accounts" (a preview without a database, say). They live apart
// from the modules that throw them, with no imports, so the hook can recognise them without loading the database
// or Better Auth on every request.

/** Thrown when the site runs without a database: no DATABASE_URL outside local development. */
export class DbNotConfiguredError extends Error {
	constructor() {
		super('DATABASE_URL is not set');
		this.name = 'DbNotConfiguredError';
	}
}

/** Thrown when sign-in can't run: no BETTER_AUTH_SECRET outside local development. */
export class AuthNotConfiguredError extends Error {
	constructor() {
		super('BETTER_AUTH_SECRET is not set');
		this.name = 'AuthNotConfiguredError';
	}
}

/** Thrown when there is no way to send mail: no RESEND_API_KEY outside local development. */
export class MailNotConfiguredError extends Error {
	constructor() {
		super('RESEND_API_KEY is not set');
		this.name = 'MailNotConfiguredError';
	}
}

/** Thrown when saved people can't be sealed: no PEOPLE_DATA_KEY outside local development, or not 32 bytes. */
export class DataKeyNotConfiguredError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'DataKeyNotConfiguredError';
	}
}

/** Thrown when billing can't run: no STRIPE_SECRET_KEY (outside local development), STRIPE_PRICE_ID or STRIPE_WEBHOOK_SECRET. */
export class BillingNotConfiguredError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'BillingNotConfiguredError';
	}
}

/** True for any of these: the account routes then answer 503 and the pages work signed out. */
export function isNotConfigured(e: unknown): boolean {
	return (
		e instanceof DbNotConfiguredError ||
		e instanceof AuthNotConfiguredError ||
		e instanceof MailNotConfiguredError ||
		e instanceof DataKeyNotConfiguredError ||
		e instanceof BillingNotConfiguredError
	);
}
