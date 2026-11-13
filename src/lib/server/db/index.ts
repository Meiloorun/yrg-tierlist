import { DATABASE_URL } from '$app/env/private';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

function createDatabase(url: string) {
	const client = postgres(url, { max: 10 });
	return drizzle(client, { schema });
}

let database: ReturnType<typeof createDatabase> | undefined;

// Reuse one connection pool, and only initialise it when a server operation needs it.
export function getDb() {
	if (!database) {
		if (!DATABASE_URL) {
			throw new Error('Set DATABASE_URL in .env or the Railway service variables.');
		}
		database = createDatabase(DATABASE_URL);
	}
	return database;
}
