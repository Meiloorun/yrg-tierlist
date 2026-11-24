import { error } from '@sveltejs/kit';
import { getGlobalStats } from '#lib/server/stats.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	try {
		return await getGlobalStats();
	} catch {
		error(503, 'Stats are temporarily unavailable. Please try again shortly.');
	}
};
