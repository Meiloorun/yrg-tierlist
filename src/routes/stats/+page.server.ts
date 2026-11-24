import { getGlobalStats } from '#lib/server/stats.ts';
import { listMembers } from '#lib/server/members.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	// Stream the page shell immediately, then send profiles and cached aggregates.
	// Convert failures to a safe result so a streamed rejection is always handled.
	return {
		results: Promise.all([getGlobalStats(), listMembers()]).then(
			([stats, members]) => ({ ok: true as const, stats, members }),
			() => ({ ok: false as const })
		)
	};
};
