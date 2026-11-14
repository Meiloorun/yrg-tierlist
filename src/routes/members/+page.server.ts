import { error, fail } from '@sveltejs/kit';
import { dev } from '$app/env';
import { createMember, listMembers, updateMember, MemberError } from '#lib/server/members.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		return { members: await listMembers(), canAddMembers: dev };
	} catch {
		error(503, 'Members are temporarily unavailable. Please try again shortly.');
	}
};

export const actions: Actions = {
	create: async ({ request }) => {
		// Replace this development-only gate with an admin session check when auth is added.
		if (!dev) return fail(403, { message: 'Adding members requires admin access.' });
		const form = await request.formData();
		const twitchUsername = form.get('twitchUsername');
		const twitterUsername = form.get('twitterUsername');
		if ((twitchUsername !== null && typeof twitchUsername !== 'string') ||
			(twitterUsername !== null && typeof twitterUsername !== 'string')) {
			return fail(400, { message: 'Enter a Twitch or Twitter username.' });
		}
		try {
			await createMember({ twitchUsername, twitterUsername });
			return { success: true };
		} catch (caught) {
			if (caught instanceof MemberError) {
				return fail(caught.code === 'USERNAME_TAKEN' ? 409 : 400, { message: caught.message });
			}
			return fail(500, { message: 'Unable to add the member. Please try again.' });
		}
	},
	update: async ({ request }) => {
		if (!dev) return fail(403, { message: 'Editing members requires admin access.' });
		const form = await request.formData();
		const id = form.get('id');
		const twitchUsername = form.get('twitchUsername');
		const twitterUsername = form.get('twitterUsername');
		if (typeof id !== 'string' ||
			(twitchUsername !== null && typeof twitchUsername !== 'string') ||
			(twitterUsername !== null && typeof twitterUsername !== 'string')) {
			return fail(400, { message: 'Provide a member ID and valid usernames.' });
		}
		try {
			const member = await updateMember(id, { twitchUsername, twitterUsername });
			if (!member) return fail(404, { message: 'This member no longer exists. Refresh the page and try again.' });
			return { success: true };
		} catch (caught) {
			if (caught instanceof MemberError) {
				return fail(caught.code === 'USERNAME_TAKEN' ? 409 : 400, { message: caught.message });
			}
			return fail(500, { message: 'Unable to update the member. Please try again.' });
		}
	}
};
