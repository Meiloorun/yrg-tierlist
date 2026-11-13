import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
	dialect: 'postgresql',
	schema: './src/lib/server/db/schema.ts',
	out: './drizzle',
	// Generation is offline; migrate/studio require DATABASE_URL to be set.
	dbCredentials: { url: process.env.DATABASE_URL ?? '' }
});
