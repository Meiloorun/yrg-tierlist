export const TIER_LABELS = ['S', 'A', 'B', 'C', 'D', 'WHO?'] as const;
export type Tier = typeof TIER_LABELS[number];
const TIER_COLORS: Record<Tier, string> = {
	S: 'bg-tier-s', A: 'bg-tier-a', B: 'bg-tier-b', C: 'bg-tier-c', D: 'bg-tier-d', 'WHO?': 'bg-tier-unknown'
};
export const TIERS = TIER_LABELS.map((label) => ({ label, color: TIER_COLORS[label] }));
export type Placements = Partial<Record<string, Tier>>;
export const DRAFT_STORAGE_KEY = 'yrg-tierlist:draft:v1';
export const isTier = (value: unknown): value is Tier => typeof value === 'string' && TIER_LABELS.some((tier) => tier === value);
export const isMemberId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export function cleanPlacements(value: unknown, memberIds: readonly string[]): Placements {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
	const available = new Set(memberIds);
	return Object.fromEntries(Object.entries(value).filter(([id, tier]) => available.has(id) && isTier(tier))) as Placements;
}

export function readDraft(raw: string | null, memberIds: readonly string[]): Placements | null {
	if (raw === null) return null;
	try {
		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== 'object' || !('version' in parsed) || parsed.version !== 1 ||
			!('placements' in parsed) || !parsed.placements || typeof parsed.placements !== 'object' || Array.isArray(parsed.placements)) return null;
		return cleanPlacements(parsed.placements, memberIds);
	} catch { return null; }
}

export function placementSignature(placements: Placements): string {
	return JSON.stringify(TIER_LABELS.map(tier => Object.keys(placements).filter(id => placements[id] === tier)));
}

/** Object entry order records left-to-right placement within each tier. */
export function movePlacement(placements: Placements, id: string, tier: Tier | 'pool', beforeId: string | null = null): Placements {
	if (id === beforeId) return placements;
	const entries = Object.entries(placements).filter(([memberId]) => memberId !== id);
	if (tier !== 'pool') {
		const index = entries.findIndex(([memberId, value]) => memberId === beforeId && value === tier);
		entries.splice(index < 0 ? entries.length : index, 0, [id, tier]);
	}
	return Object.fromEntries(entries) as Placements;
}
