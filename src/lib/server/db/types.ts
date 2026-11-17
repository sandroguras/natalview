/** A user's whole My people list, stored as one opaque (already encrypted) text blob, with its version. */
export interface PeopleTable {
	user_id: string;
	data: string;
	version: number;
	updated_at: Date;
}

/** Every table the site's own code reads or writes through Kysely. */
export interface Database {
	people: PeopleTable;
	_migrations: { name: string; at: Date };
}
