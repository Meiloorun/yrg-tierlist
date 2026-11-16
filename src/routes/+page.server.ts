import { error } from '@sveltejs/kit';
import { listMembers } from '#lib/server/members.ts';
import { ensureBrowserId } from '#lib/server/anonymous-browser.ts';
import { getSubmission } from '#lib/server/submissions.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, url, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const { browserId, isNew } = ensureBrowserId(cookies, url);
	try {
		const [members, submission] = await Promise.all([listMembers(), isNew ? Promise.resolve(null) : getSubmission(browserId)]);
		return { members, submission };
	} catch {
		error(503, 'Unable to load the community members. Please try again shortly.');
	}
};
