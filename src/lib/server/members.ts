import { asc, eq } from 'drizzle-orm';
import { getDb } from './db';
import { members } from './db/schema';
import { parseMemberInput, rethrowMemberError, validateMemberId } from './member-input';
import type { MemberInput } from './member-input';
import { invalidateGlobalStats } from './stats.ts';

export { MemberError } from './member-input';
export type { MemberInput } from './member-input';
export type Member = typeof members.$inferSelect;

/** Returns the complete community roster, in a stable order. */
export async function listMembers(): Promise<Member[]> {
	return getDb().select().from(members).orderBy(asc(members.id));
}

export async function getMember(id: string): Promise<Member | null> {
	validateMemberId(id);
	const [member] = await getDb().select().from(members).where(eq(members.id, id)).limit(1);
	return member ?? null;
}

export async function createMember(input: MemberInput): Promise<Member> {
	const values = parseMemberInput(input, 'create');
	try {
		const [member] = await getDb().insert(members).values(values).returning();
		return member;
	} catch (error) {
		rethrowMemberError(error);
	}
}

/** Omitted/undefined fields stay unchanged; null or blank clears a username or image URL. */
export async function updateMember(id: string, input: MemberInput): Promise<Member | null> {
	validateMemberId(id);
	const values = parseMemberInput(input, 'update');
	try {
		// The database validates the final row atomically, including concurrent updates.
		const [member] = await getDb().update(members).set(values).where(eq(members.id, id)).returning();
		return member ?? null;
	} catch (error) {
		rethrowMemberError(error);
	}
}

/** Permanently deletes the member and returns the deleted row, or null if missing. */
export async function deleteMember(id: string): Promise<Member | null> {
	validateMemberId(id);
	const [member] = await getDb().delete(members).where(eq(members.id, id)).returning();
	if (member) invalidateGlobalStats();
	return member ?? null;
}
