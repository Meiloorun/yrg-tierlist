import { error, fail } from '@sveltejs/kit';
import { dev } from '$app/env';
import { createMember, deleteMember, listMembers, updateMember, MemberError } from '#lib/server/members.ts';
import { pullProfilePicture } from '#lib/server/member-profile-picture.ts';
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
			const member = await createMember({ twitchUsername, twitterUsername });
			const profiles: { platform: 'twitch' | 'twitter'; username: string }[] = [];
			if (member.twitchUsername) profiles.push({ platform: 'twitch', username: member.twitchUsername });
			if (member.twitterUsername) profiles.push({ platform: 'twitter', username: member.twitterUsername });
			// The member is already saved. A failed image lookup should not turn this into
			// a failed creation or prompt a duplicate submission. Try both independently.
			const results = await Promise.allSettled(profiles.map(({ username, platform }) => pullProfilePicture(username, platform)));
			const failed = profiles.filter((_, index) => results[index].status === 'rejected')
				.map(({ platform }) => platform === 'twitch' ? 'Twitch' : 'Twitter');
			return {
				success: true,
				message: failed.length
					? `Member added. ${failed.join(' and ')} pictures couldn't be loaded. Retry using Edit > Update picture.`
					: 'Member added.'
			};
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
	},
	delete: async ({ request }) => {
		if (!dev) return fail(403, { message: 'Deleting members requires admin access.' });
		const form = await request.formData();
		const id = form.get('id');
		if (typeof id !== 'string') return fail(400, { message: 'Provide a valid member ID.' });
		try {
			const member = await deleteMember(id);
			if (!member) return fail(404, { message: 'This member no longer exists. Refresh the page and try again.' });
			return { success: true };
		} catch (caught) {
			if (caught instanceof MemberError) return fail(400, { message: caught.message });
			return fail(500, { message: 'Unable to delete the member. Please try again.' });
		}
	},
	pullPicture: async ({ request }) => {
		if (!dev) return fail(403, { message: 'Updating pictures requires admin access.' });
		const form = await request.formData();
		const username = form.get('username');
		const platform = form.get('platform');
		if (typeof username !== 'string' || (platform !== 'twitch' && platform !== 'twitter')) {
			return fail(400, { message: 'Provide a username and choose Twitch or Twitter.' });
		}
		try {
			await pullProfilePicture(username, platform);
			return { success: true };
		} catch (caught) {
			if (caught instanceof MemberError) return fail(400, { message: caught.message });
			return fail(502, { message: 'Unable to update the profile picture. Please try again.' });
		}
	}
};
