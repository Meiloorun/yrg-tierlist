import { and, eq } from 'drizzle-orm';
import { getDb } from './db/index.ts';
import { members } from './db/schema.ts';
import { getMember, MemberError, type Member } from './members.ts';
import { parseMemberInput } from './member-input.ts';

export type ProfilePlatform = 'twitch' | 'twitter';

/** Resolve a member's avatar once and save its direct image URL (not the image file). */
export async function pullProfilePicture(memberId: string, platform: ProfilePlatform): Promise<Member> {
	if (platform !== 'twitch' && platform !== 'twitter') {
		throw new MemberError('INVALID_INPUT', 'Choose Twitch or Twitter to pull a profile picture.');
	}
	const member = await getMember(memberId);
	if (!member) throw new Error('Member not found.');
	const username = platform === 'twitch' ? member.twitchUsername : member.twitterUsername;
	if (!username) throw new MemberError('INVALID_INPUT', `This member has no ${platform} username.`);

	const provider = platform === 'twitter' ? 'x' : 'twitch';
	const endpoint = new URL(`https://unavatar.io/${provider}/${encodeURIComponent(username)}`);
	endpoint.searchParams.set('json', 'true');
	endpoint.searchParams.set('fallback', 'false');

	let response: Response;
	try {
		response = await fetch(endpoint, {
			headers: { accept: 'application/json' },
			signal: AbortSignal.timeout(15_000)
		});
	} catch (cause) {
		throw new Error('Unable to reach Unavatar. Please try again.', { cause });
	}
	if (!response.ok) {
		if (response.status === 404) throw new Error(`No ${platform} profile picture was found.`);
		if (response.status === 429) throw new Error('Unavatar request limit reached. Please try again later.');
		throw new Error(`Unavatar could not retrieve the profile picture (HTTP ${response.status}).`);
	}

	let payload: unknown;
	try {
		payload = await response.json();
	} catch (cause) {
		throw new Error('Unavatar returned an invalid response.', { cause });
	}
	// The live avatar endpoint returns { url }; also accept the documented success envelope.
	const result = payload as { url?: unknown; status?: unknown; data?: { url?: unknown } } | null;
	const imageUrl = result?.status === 'success' ? result.data?.url : result?.url;
	if ((result?.status !== undefined && result.status !== 'success') || typeof imageUrl !== 'string' || !imageUrl.trim()) {
		throw new Error('Unavatar did not return a profile image URL.');
	}
	const imageField = platform === 'twitch' ? 'twitchProfileImageUrl' : 'twitterProfileImageUrl';
	const values = parseMemberInput({ [imageField]: imageUrl }, 'update');
	const usernameColumn = platform === 'twitch' ? members.twitchUsername : members.twitterUsername;
	// A slow network lookup must not attach the old account's picture to a renamed member.
	const [updated] = await getDb().update(members).set(values)
		.where(and(eq(members.id, memberId), eq(usernameColumn, username))).returning();
	if (!updated) throw new Error('The member was removed or their username changed. Please try again.');
	return updated;
}
