import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	// The connection helper requires this at first use, rather than during a build.
	DATABASE_URL: { schema: (value: string | undefined) => value }
});
