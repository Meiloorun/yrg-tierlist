import type { Tier } from './tierlist.ts';

export type TierCounts = Record<Tier, number>;
export const RATED_TIERS = ['S', 'A', 'B', 'C', 'D'] as const;

// WHO? measures recognition, so it must not lower a member's average rating.
export function summarizeTierCounts(counts: TierCounts) {
	const ratingCount = RATED_TIERS.reduce((total, tier) => total + counts[tier], 0);
	const score = RATED_TIERS.reduce((total, tier, index) => total + counts[tier] * (5 - index), 0);
	const average = ratingCount ? score / ratingCount : null;
	return {
		average,
		averageTier: average === null ? null : RATED_TIERS[Math.max(0, Math.min(4, Math.round(5 - average)))],
		ratingCount,
		whoCount: counts['WHO?'],
		placementCount: ratingCount + counts['WHO?']
	};
}
