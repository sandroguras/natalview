// For Better Auth's CLI only, which writes the SQL of its tables from the site's real settings:
//   npx auth@1.7.25 generate --config scripts/auth-config.ts --output src/lib/server/db/migrations/0001_auth.sql --yes
// The CLI compares the settings with an empty in-memory database, so the SQL creates every table. The site never imports this.
import { PGlite } from '@electric-sql/pglite';
import { betterAuth } from 'better-auth';
import { Kysely, PGliteDialect } from 'kysely';
import type { Database } from '../src/lib/server/db/types';
import { authOptions } from '../src/lib/server/auth/options';

export const auth = betterAuth(
	authOptions({
		db: new Kysely<Database>({ dialect: new PGliteDialect({ pglite: new PGlite() }) }),
		secret: 'only-for-the-cli-schema-generation-0123456789',
		trustedOrigins: [],
		sendCode: async () => {}
	})
);
