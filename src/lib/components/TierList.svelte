<script lang="ts">
	import TierMember from './TierMember.svelte';
	import type { CardMember } from './MemberCard.svelte';

	const tiers = [
		{ label: 'S', color: 'bg-red-300' },
		{ label: 'A', color: 'bg-orange-300' },
		{ label: 'B', color: 'bg-amber-200' },
		{ label: 'C', color: 'bg-lime-200' },
		{ label: 'D', color: 'bg-emerald-200' },
		{ label: 'WHO?', color: 'bg-sky-300' }
	] as const;
	type Tier = typeof tiers[number]['label'];
	let { members }: { members: CardMember[] } = $props();
	let placements = $state<Partial<Record<string, Tier>>>({});
	let selectedId = $state<string | null>(null);
	let draggingId = $state<string | null>(null);
	let dropTarget = $state<Tier | 'pool' | null>(null);
	let announcement = $state('');
	const roster = $derived([...new Map(members.map((member) => [member.id, member])).values()]);
	// Partition once so the pool and every tier always agree on a member's location.
	const board = $derived.by(() => {
		const pool: CardMember[] = [];
		const ranked = new Map<Tier, CardMember[]>(tiers.map((tier) => [tier.label, []]));
		for (const member of roster) {
			const tier = placements[member.id];
			if (tier && ranked.has(tier)) ranked.get(tier)!.push(member);
			else pool.push(member);
		}
		return { pool, ranked };
	});
	const unranked = $derived(board.pool);
	const rankedCount = $derived(roster.length - unranked.length);
	const selected = $derived(roster.find((member) => member.id === selectedId));

	function selectMember(member: CardMember) {
		selectedId = selectedId === member.id ? null : member.id;
		announcement = selectedId ? `Selected ${member.twitchUsername ?? member.twitterUsername}. Choose a tier, or return them to the member pool.` : 'Selection cleared.';
	}

	function place(id: string | null, tier: Tier | 'pool') {
		const member = roster.find((member) => member.id === id);
		if (!member) return;
		const next = { ...placements };
		delete next[member.id];
		if (tier !== 'pool') next[member.id] = tier;
		placements = next;
		selectedId = null;
		draggingId = null;
		dropTarget = null;
		announcement = `${member.twitchUsername ?? member.twitterUsername} moved to ${tier === 'pool' ? 'the member pool' : `${tier} tier`}.`;
	}

	function startDrag(event: DragEvent, member: CardMember) {
		if (!event.dataTransfer) return;
		draggingId = member.id;
		selectedId = null;
		event.dataTransfer.setData('text/plain', member.id);
		event.dataTransfer.effectAllowed = 'move';
	}

	function dragOver(event: DragEvent, tier: Tier | 'pool') {
		if (!draggingId) return;
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
		dropTarget = tier;
	}

	function drop(event: DragEvent, tier: Tier | 'pool') {
		event.preventDefault();
		// Only accept members dragged from this board, not arbitrary external data.
		if (draggingId) place(draggingId, tier);
	}

	function endDrag() { draggingId = null; dropTarget = null; }
</script>

<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
	<p class="text-sm text-zinc-400">{rankedCount} of {roster.length} ranked</p>
	<button type="button" disabled={rankedCount === 0} onclick={() => { placements = {}; selectedId = null; announcement = 'Tierlist reset. All members returned to the pool.'; }} class="rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-zinc-400 focus-visible:outline-2 focus-visible:outline-lime-300 disabled:opacity-40">Reset tierlist</button>
</div>

<p class="mb-4 text-sm text-zinc-400">Drag members into a tier, or select a member and tap a tier letter.</p>
<p role="status" class="mb-4 min-h-5 text-sm text-lime-300">{announcement}</p>

<section aria-label="Community tierlist" class="overflow-hidden rounded-xl border border-zinc-700">
	{#each tiers as tier (tier.label)}
		{@const ranked = board.ranked.get(tier.label) ?? []}
		<section
			aria-label={`${tier.label} tier`}
			ondragover={(event) => dragOver(event, tier.label)}
			ondrop={(event) => drop(event, tier.label)}
			ondragleave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) dropTarget = null; }}
			class="flex min-h-24 border-b border-zinc-700 last:border-b-0 {dropTarget === tier.label ? 'bg-lime-300/15' : 'bg-zinc-900/60'}"
		>
			<button type="button" disabled={!selected} onclick={() => place(selectedId, tier.label)} aria-label={selected ? `Place ${selected.twitchUsername ?? selected.twitterUsername} in ${tier.label} tier` : `${tier.label} tier. Select a member to place them here.`} class="{tier.color} w-14 shrink-0 text-2xl font-black text-zinc-950 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-zinc-950 sm:w-20">
				{tier.label}
			</button>
			<div class="flex min-w-0 flex-1 flex-wrap items-center gap-2 p-3">
				{#each ranked as member (member.id)}
					<TierMember {member} selected={selectedId === member.id} dragging={draggingId === member.id} onselect={() => selectMember(member)} ondragstart={(event) => startDrag(event, member)} ondragend={endDrag} />
				{:else}
					<p class="text-xs text-zinc-500">{selected ? `Tap ${tier.label} to place your selected member` : 'Drag members here'}</p>
				{/each}
			</div>
		</section>
	{/each}
</section>

<section
	aria-labelledby="member-pool-title"
	ondragover={(event) => dragOver(event, 'pool')}
	ondrop={(event) => drop(event, 'pool')}
	ondragleave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) dropTarget = null; }}
	class="mt-8 rounded-2xl border border-dashed p-4 sm:p-5 {dropTarget === 'pool' ? 'border-lime-300 bg-lime-300/10' : 'border-zinc-700 bg-zinc-900/40'}"
>
	<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
		<h2 id="member-pool-title" class="text-lg font-bold">Members <span class="ml-2 text-sm font-normal text-zinc-400">{unranked.length} unranked</span></h2>
		{#if selected && placements[selected.id]}
			<button type="button" onclick={() => place(selectedId, 'pool')} class="rounded-lg border border-zinc-600 px-3 py-2 text-xs font-semibold text-zinc-300 hover:text-lime-300 focus-visible:outline-2 focus-visible:outline-lime-300">Return selected member here</button>
		{/if}
	</div>
	<div class="flex flex-wrap gap-3">
		{#each unranked as member (member.id)}
			<TierMember {member} selected={selectedId === member.id} dragging={draggingId === member.id} onselect={() => selectMember(member)} ondragstart={(event) => startDrag(event, member)} ondragend={endDrag} />
		{:else}
			<p class="py-4 text-sm text-zinc-400">{roster.length ? 'Everyone is ranked. Drag a member back here to unrank them.' : 'No members have been added yet.'}</p>
		{/each}
	</div>
</section>
<p class="mt-4 text-xs text-zinc-500">This is your draft. Refreshing the page resets your placements.</p>
