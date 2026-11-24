import { eq, getTableColumns, sql } from 'drizzle-orm';
import { getDb } from './db/index.ts';
import { members, submissions, submissionPlacements } from './db/schema.ts';
import { summarizeTierCounts } from '../stats.ts';
import type { Tier } from '../tierlist.ts';

export async function getGlobalStats() {
	const countTier = (tier: Tier) => sql<number>`count(*) filter (where ${submissionPlacements.tier} = ${tier})`.mapWith(Number);
	// Aggregate in PostgreSQL; browser identities and individual ballots stay on the server.
	return getDb().transaction(async (tx) => {
		const [totals] = await tx.select({ count: sql<number>`count(*)`.mapWith(Number) }).from(submissions);
		const rows = await tx.select({
			member: getTableColumns(members),
			counts: { S: countTier('S'), A: countTier('A'), B: countTier('B'), C: countTier('C'), D: countTier('D'), 'WHO?': countTier('WHO?') }
		}).from(members).leftJoin(submissionPlacements, eq(members.id, submissionPlacements.memberId)).groupBy(members.id);
		const memberStats = rows.map(({ member, counts }) => ({ member, counts, ...summarizeTierCounts(counts) }));
		return {
			submissionCount: totals.count,
			ratingCount: memberStats.reduce((total, row) => total + row.ratingCount, 0),
			whoCount: memberStats.reduce((total, row) => total + row.whoCount, 0),
			members: memberStats
		};
	}, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}
