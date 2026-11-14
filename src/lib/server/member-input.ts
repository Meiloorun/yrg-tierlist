export type MemberInput = {
	twitchUsername?: string | null;
	twitterUsername?: string | null;
};

export class MemberError extends Error {
	readonly code: 'INVALID_INPUT' | 'USERNAME_TAKEN';

	constructor(code: MemberError['code'], message: string) {
		super(message);
		this.name = 'MemberError';
		this.code = code;
	}
}

function normalizeUsername(value: unknown): string | null {
	if (value === null) return null;
	if (typeof value !== 'string') {
		throw new MemberError('INVALID_INPUT', 'Usernames must be strings or null.');
	}
	const username = value.trim().replace(/^@/, '').toLowerCase();
	if (!username) return null;
	if (!/^[a-z0-9_]+$/.test(username)) {
		throw new MemberError('INVALID_INPUT', 'Enter a username using letters, numbers, or underscores, rather than a profile URL.');
	}
	return username;
}

// Accept unknown at the validation boundary, including data from JSON or form actions.
export function parseMemberInput(input: unknown, mode: 'create' | 'update'): MemberInput {
	if (typeof input !== 'object' || input === null || Array.isArray(input)) {
		throw new MemberError('INVALID_INPUT', 'Member input must be an object.');
	}
	const fields = ['twitchUsername', 'twitterUsername'] as const;
	if (Object.keys(input).some((key) => !fields.includes(key as typeof fields[number]))) {
		throw new MemberError('INVALID_INPUT', 'Only Twitch and Twitter usernames can be changed.');
	}
	const values = input as Record<string, unknown>;
	const result: MemberInput = {};
	for (const field of fields) {
		if (Object.hasOwn(values, field) && values[field] !== undefined) {
			result[field] = normalizeUsername(values[field]);
		}
	}
	if (mode === 'create' && !result.twitchUsername && !result.twitterUsername) {
		throw new MemberError('INVALID_INPUT', 'Provide at least one Twitch or Twitter username.');
	}
	if (mode === 'update' && Object.keys(result).length === 0) {
		throw new MemberError('INVALID_INPUT', 'Provide at least one username field to update.');
	}
	return result;
}

export function validateMemberId(id: string): void {
	if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
		throw new MemberError('INVALID_INPUT', 'Member ID must be a UUID.');
	}
}

// Drizzle wraps driver errors in `cause`. Translate only known member constraints.
export function rethrowMemberError(error: unknown): never {
	let current = error;
	const visited = new Set<unknown>();
	while (current && typeof current === 'object' && !visited.has(current)) {
		visited.add(current);
		const detail = current as { code?: string; constraint_name?: string; cause?: unknown };
		if (detail.code === '23505' &&
			(detail.constraint_name === 'members_twitch_username_unique' ||
			 detail.constraint_name === 'members_twitter_username_unique')) {
			const platform = detail.constraint_name.includes('twitch') ? 'Twitch' : 'Twitter';
			throw new MemberError('USERNAME_TAKEN', `That ${platform} username already belongs to a member.`);
		}
		if (detail.code === '23514' && detail.constraint_name === 'members_requires_username') {
			throw new MemberError('INVALID_INPUT', 'A member must keep at least one Twitch or Twitter username.');
		}
		current = detail.cause;
	}
	throw error;
}
