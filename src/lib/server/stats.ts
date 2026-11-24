import { sql } from 'drizzle-orm';
import { getDb } from './db/index.ts';
import { submissions, submissionPlacements } from './db/schema.ts';
import { summarizeTierCounts } from '../stats.ts';
import type { Tier } from '../tierlist.ts';
import { createInvalidatedCache } from './invalidated-cache.ts';

const cache = createInvalidatedCache(calculateGlobalStats);
export const getGlobalStats = cache.get;
export const invalidateGlobalStats = cache.invalidate;

async function calculateGlobalStats() {
	const countTier = (tier: Tier) => sql<number>`count(*) filter (where ${submissionPlacements.tier} = ${tier})`.mapWith(Number);
	// Aggregate in PostgreSQL; browser identities and individual ballots stay on the server.
	return getDb().transaction(async (tx) => {
		const [totals] = await tx.select({ count: sql<number>`count(*)`.mapWith(Number) }).from(submissions);
		const rows = await tx.select({
			memberId: submissionPlacements.memberId,
			counts: { S: countTier('S'), A: countTier('A'), B: countTier('B'), C: countTier('C'), D: countTier('D'), 'WHO?': countTier('WHO?') }
		}).from(submissionPlacements).groupBy(submissionPlacements.memberId);
		const memberStats = rows.map(({ memberId, counts }) => ({ memberId, counts, ...summarizeTierCounts(counts) }));
		return {
			submissionCount: totals.count,
			ratingCount: memberStats.reduce((total, row) => total + row.ratingCount, 0),
			whoCount: memberStats.reduce((total, row) => total + row.whoCount, 0),
			memberStats
		};
	}, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}
