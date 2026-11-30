import { asc, eq, inArray, sql } from 'drizzle-orm';
import { getDb } from './db/index.ts';
import { members, submissions, submissionPlacements } from './db/schema.ts';
import { isMemberId, isTier, type Placements } from '../tierlist.ts';
import { invalidateGlobalStats } from './stats.ts';

export class SubmissionError extends Error {
	readonly status: number;
	constructor(status: number, message: string) { super(message); this.name = 'SubmissionError'; this.status = status; }
}

export function validateSubmission(input: unknown): Placements {
	if (!input || typeof input !== 'object' || Array.isArray(input)) throw new SubmissionError(400, 'Placements must be an object.');
	const entries = Object.entries(input);
	if (!entries.length) throw new SubmissionError(400, 'Rank at least one member before submitting.');
	const result: Placements = {};
	for (const [id, tier] of entries) {
		if (!isMemberId(id) || !isTier(tier)) throw new SubmissionError(400, 'The tierlist contains an invalid member or tier.');
		const normalized = id.toLowerCase();
		if (Object.hasOwn(result, normalized)) throw new SubmissionError(400, 'A member can appear only once.');
		result[normalized] = tier;
	}
	return result;
}

export async function getSubmission(browserId: string) {
	const rows = await getDb().select({
		id: submissions.id, updatedAt: submissions.updatedAt, memberId: submissionPlacements.memberId, tier: submissionPlacements.tier
	}).from(submissions).leftJoin(submissionPlacements, eq(submissions.id, submissionPlacements.submissionId))
		.where(eq(submissions.browserId, browserId)).orderBy(asc(submissionPlacements.position), asc(submissionPlacements.memberId));
	if (!rows.length) return null;
	const placements: Placements = {};
	for (const row of rows) if (row.memberId && row.tier) placements[row.memberId] = row.tier;
	return { id: rows[0].id, updatedAt: rows[0].updatedAt.toISOString(), placements };
}

export async function saveSubmission(browserId: string, input: unknown) {
	const placements = validateSubmission(input);
	const saved = await getDb().transaction(async (tx) => {
		const ids = Object.keys(placements);
		const current = await tx.select({ id: members.id }).from(members).where(inArray(members.id, ids));
		if (current.length !== ids.length) throw new SubmissionError(400, 'The member roster has changed. Refresh the page and review your tierlist.');
		// The unique browser ID serializes concurrent submissions; replacement is atomic.
		const [submission] = await tx.insert(submissions).values({ browserId })
			.onConflictDoUpdate({ target: submissions.browserId, set: { updatedAt: sql`now()` },
				setWhere: sql`${submissions.updatedAt} <= now() - interval '3 seconds'`
			}).returning({ id: submissions.id, updatedAt: submissions.updatedAt });
		if (!submission) throw new SubmissionError(429, 'Please wait a few seconds before submitting again.');
		await tx.delete(submissionPlacements).where(eq(submissionPlacements.submissionId, submission.id));
		await tx.insert(submissionPlacements).values(ids.map((memberId, position) => ({ submissionId: submission.id, memberId, tier: placements[memberId]!, position })));
		return { id: submission.id, updatedAt: submission.updatedAt.toISOString(), placements };
	});
	// Only invalidate once the transaction has successfully committed.
	invalidateGlobalStats();
	return saved;
}
