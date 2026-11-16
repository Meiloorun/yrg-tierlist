import { error } from '@sveltejs/kit';
import { listMembers } from '#lib/server/members.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		return { members: await listMembers() };
	} catch {
		error(503, 'Unable to load the community members. Please try again shortly.');
	}
};
