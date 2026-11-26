import { eq, sql } from 'drizzle-orm';
import { getDb } from './db/index.ts';
import { members } from './db/schema.ts';
import type { Member } from './members.ts';
import { MemberError, parseMemberInput } from './member-input.ts';
import { ProfilePictureRateLimitError } from './profile-picture-errors.ts';

export type ProfilePlatform = 'twitch' | 'twitter';

async function twitterImageExists(url: string, signal: AbortSignal): Promise<boolean> {
	// Only probe Twitter's image host, never arbitrary URLs returned by a provider.
	if (new URL(url).hostname !== 'pbs.twimg.com') throw new Error('Unavatar returned an unexpected Twitter image host.');
	const options = { signal, redirect: 'error' as const, cache: 'no-store' as const };
	let response = await fetch(url, { ...options, method: 'HEAD' });
	if (response.status === 405 || response.status === 501) {
		response = await fetch(url, { ...options, method: 'GET' });
		await response.body?.cancel();
	}
	if (response.status === 404 || response.status === 410) return false;
	if (response.status === 429) throw new ProfilePictureRateLimitError('Twitter image CDN', response.headers);
	if (!response.ok || !response.headers.get('content-type')?.toLowerCase().startsWith('image/')) {
		throw new Error('Unable to verify the Twitter profile picture. Please try again.');
	}
	return true;
}

/** Resolve a member's avatar once and save its direct image URL (not the image file). */
export async function pullProfilePicture(username: string, platform: ProfilePlatform): Promise<Member> {
	if (platform !== 'twitch' && platform !== 'twitter') {
		throw new MemberError('INVALID_INPUT', 'Choose Twitch or Twitter to pull a profile picture.');
	}
	const usernameField = platform === 'twitch' ? 'twitchUsername' : 'twitterUsername';
	const normalizedUsername = parseMemberInput({ [usernameField]: username }, 'create')[usernameField]!.toLowerCase();

	const provider = platform === 'twitch' ? 'DecAPI' : 'Unavatar';
	const endpoint = platform === 'twitch'
		? new URL(`https://decapi.me/twitch/avatar/${encodeURIComponent(normalizedUsername)}`)
		: new URL(`https://unavatar.io/x/${encodeURIComponent(normalizedUsername)}`);
	if (platform === 'twitter') {
		endpoint.searchParams.set('json', 'true');
		endpoint.searchParams.set('fallback', 'false');
	}
	const signal = AbortSignal.timeout(15_000);
	const imageField = platform === 'twitch' ? 'twitchProfileImageUrl' : 'twitterProfileImageUrl';

	async function lookup(refresh = false) {
		const url = new URL(endpoint);
		if (refresh) url.searchParams.set('_refresh', String(Date.now()));

		let response: Response;
		try {
			response = await fetch(url, {
				headers: { accept: platform === 'twitch' ? 'text/plain' : 'application/json' },
				signal
			});
		} catch (cause) {
			throw new Error(`Unable to reach ${provider}. Please try again.`, { cause });
		}
		if (!response.ok) {
			if (response.status === 404) throw new Error(`No ${platform} profile picture was found.`);
			if (response.status === 429) throw new ProfilePictureRateLimitError(provider, response.headers);
			throw new Error(`${provider} could not retrieve the profile picture (HTTP ${response.status}).`);
		}
	
		let imageUrl: unknown;
		try {
			if (platform === 'twitch') {
				// DecAPI returns the CDN URL as plain text, including on successful lookups.
				imageUrl = (await response.text()).trim();
			} else {
				// Accept both Unavatar's flat response and its success envelope.
				const result = await response.json() as { url?: unknown; status?: unknown; code?: unknown; data?: { url?: unknown } } | null;
				if (result?.code === 'ERATE') throw new ProfilePictureRateLimitError(provider, response.headers);
				if (result?.status !== undefined && result.status !== 'success') throw new Error('Avatar lookup failed.');
				imageUrl = result?.status === 'success' ? result.data?.url : result?.url;
			}
		} catch (cause) {
			if (cause instanceof ProfilePictureRateLimitError) throw cause;
			throw new Error(`${provider} returned an invalid response.`, { cause });
		}
		if (typeof imageUrl !== 'string' || !imageUrl.trim()) {
			throw new Error(`${provider} did not return a profile image URL.`);
		}
		if (platform === 'twitch' && /^User not found(?:\s*:.*)?$/i.test(imageUrl)) {
			throw new MemberError('INVALID_INPUT', `DecAPI could not find Twitch user @${normalizedUsername}. Check the Twitch username.`);
		}
		if (platform === 'twitch' && /^(?:rate limit|too many requests)\b/i.test(imageUrl)) {
			throw new ProfilePictureRateLimitError(provider, response.headers);
		}
		try {
			return parseMemberInput({ [imageField]: imageUrl }, 'update');
		} catch (cause) {
			// Provider error text is not a user-entered image URL validation error.
			throw new Error(`${provider} did not return a valid profile image URL. Please try again.`, { cause });
		}
	}

	let values = await lookup();
	if (platform === 'twitter' && !await twitterImageExists(values.twitterProfileImageUrl!, signal)) {
		// Bypass Unavatar's edge cache once, only when Twitter confirms an expired URL.
		values = await lookup(true);
		if (!await twitterImageExists(values.twitterProfileImageUrl!, signal)) {
			throw new Error('The Twitter profile picture is no longer available. Please try again later.');
		}
	}
	const usernameColumn = platform === 'twitch' ? members.twitchUsername : members.twitterUsername;
	// Match the supplied platform username directly, without a member-ID lookup.
	const [updated] = await getDb().update(members).set(values)
		.where(eq(sql`lower(${usernameColumn})`, normalizedUsername)).returning();
	if (!updated) throw new Error('No member has that platform username. Save the username before updating its picture.');
	return updated;
}
