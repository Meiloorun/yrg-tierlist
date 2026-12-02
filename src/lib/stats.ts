import type { Tier } from './tierlist.ts';

export type TierCounts = Record<Tier, number>;
export const RATED_TIERS = ['S', 'A', 'B', 'C', 'D'] as const;
export const RATING_PRIOR_WEIGHT = 10;

export function getRatingTier(score: number | null) {
	return score === null ? null : RATED_TIERS[Math.max(0, Math.min(4, Math.round(5 - score)))];
}

export function weightedRating(average: number | null, ratingCount: number, communityAverage: number | null): number | null {
	if (average === null || ratingCount === 0 || communityAverage === null) return null;
	return (ratingCount * average + RATING_PRIOR_WEIGHT * communityAverage) / (ratingCount + RATING_PRIOR_WEIGHT);
}

// WHO? measures recognition, so it must not lower a member's average rating.
export function summarizeTierCounts(counts: TierCounts) {
	const ratingCount = RATED_TIERS.reduce((total, tier) => total + counts[tier], 0);
	const score = RATED_TIERS.reduce((total, tier, index) => total + counts[tier] * (5 - index), 0);
	const average = ratingCount ? score / ratingCount : null;
	return {
		average,
		averageTier: getRatingTier(average),
		ratingCount,
		whoCount: counts['WHO?'],
		placementCount: ratingCount + counts['WHO?']
	};
}
