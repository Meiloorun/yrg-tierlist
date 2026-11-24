<script lang="ts">
	import CommunityLabel from '#lib/components/CommunityLabel.svelte';
	import MemberCard from '#lib/components/MemberCard.svelte';
	import { TIERS } from '#lib/tierlist.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let search = $state('');
	let sort = $state('average');
	const query = $derived(search.trim().replace(/^@/, '').toLowerCase());
	const visible = $derived(data.members.filter(({ member }) =>
		[member.twitchUsername, member.twitterUsername].some((name) => name?.toLowerCase().includes(query))
	).sort((a, b) => {
		const nameOrder = (a.member.twitchUsername ?? a.member.twitterUsername ?? '').localeCompare(b.member.twitchUsername ?? b.member.twitterUsername ?? '');
		if (sort === 'name') return nameOrder;
		if (sort === 'votes') return b.ratingCount - a.ratingCount || (b.average ?? 0) - (a.average ?? 0) || nameOrder;
		return (b.average ?? 0) - (a.average ?? 0) || b.ratingCount - a.ratingCount || nameOrder;
	}));
</script>

<svelte:head>
	<title>Community stats · YRG Tierlist</title>
	<meta name="description" content="See the YRG community's average tiers and vote distributions from submitted tierlists." />
</svelte:head>

<main class="mx-auto max-w-page px-5 py-12 sm:px-8 sm:py-20">
	<nav aria-label="Stats navigation" class="mb-10 flex gap-5 text-sm text-muted">
		<a href="/" class="rounded-sm hover:text-accent focus-visible:outline-2 focus-visible:outline-focus">Back to tierlist</a>
		<a href="/members" class="rounded-sm hover:text-accent focus-visible:outline-2 focus-visible:outline-focus">Browse members</a>
	</nav>
	<header class="mb-8">
		<p class="mb-3 text-sm font-bold tracking-[0.25em] text-accent"><CommunityLabel /></p>
		<h1 class="text-4xl font-black tracking-tight sm:text-5xl">The community's verdict</h1>
		<p class="mt-4 max-w-2xl leading-relaxed text-muted">Average ratings from every browser's latest submission. Updating a tierlist replaces its previous votes.</p>
	</header>

	<dl class="mb-8 grid gap-3 sm:grid-cols-3">
		<div class="rounded-xl border border-border bg-surface p-5"><dt class="text-sm text-muted">Submissions</dt><dd class="mt-2 text-3xl font-bold tabular-nums">{data.submissionCount.toLocaleString()}</dd></div>
		<div class="rounded-xl border border-border bg-surface p-5"><dt class="text-sm text-muted">Tier ratings</dt><dd class="mt-2 text-3xl font-bold tabular-nums">{data.ratingCount.toLocaleString()}</dd></div>
		<div class="rounded-xl border border-border bg-surface p-5"><dt class="text-sm text-muted">WHO? votes</dt><dd class="mt-2 text-3xl font-bold tabular-nums">{data.whoCount.toLocaleString()}</dd></div>
	</dl>
	<p class="mb-6 text-sm leading-relaxed text-muted">Scores use S = 5, A = 4, B = 3, C = 2 and D = 1. The displayed tier is the nearest tier to the average; exact halfway scores use the lower tier. WHO? votes and unranked members are excluded from averages. Vote counts show how much data supports each rating.</p>

	{#if data.members.length === 0}
		<p class="rounded-xl border border-dashed border-border p-8 text-center text-muted">No members have been added yet.</p>
	{:else}
		{#if data.submissionCount === 0}
			<p class="mb-6 rounded-xl border border-border bg-surface p-4 text-secondary">No submissions yet. Submit a tierlist to start the community ratings.</p>
		{/if}
		<div class="mb-6 flex flex-wrap items-end gap-4">
			<label class="flex-1 text-sm text-secondary">Search members
				<input type="search" bind:value={search} placeholder="Twitch or Twitter username" class="mt-2 block w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-content placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-focus" />
			</label>
			<label class="text-sm text-secondary">Sort by
				<select bind:value={sort} class="mt-2 block rounded-lg border border-border bg-surface px-3 py-2.5 text-content focus-visible:outline-2 focus-visible:outline-focus">
					<option value="average">Highest average</option><option value="votes">Most ratings</option><option value="name">Username</option>
				</select>
			</label>
		</div>
		<p role="status" class="mb-4 text-sm text-muted">Showing {visible.length} of {data.members.length} members</p>
		<ul class="space-y-4" aria-label="Member ratings">
			{#each visible as row (row.member.id)}
				<li class="grid items-center gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_9rem_minmax(0,1fr)]">
					<MemberCard member={row.member} />
					<div class="text-center">
						<p class="text-sm text-muted">Average rating</p>
						{#if row.average !== null}
							<p class="mt-2 flex items-center justify-center gap-2"><span class="rounded-lg px-3 py-1 text-xl font-bold text-on-tier {TIERS.find((tier) => tier.label === row.averageTier)?.color}">{row.averageTier}</span><span class="font-semibold tabular-nums">{row.average.toFixed(2)}<span class="text-sm text-muted"> / 5</span></span></p>
						{:else}<p class="mt-2 font-semibold text-secondary">Not rated yet</p>{/if}
						<p class="mt-2 text-sm text-muted">{row.ratingCount} {row.ratingCount === 1 ? 'rating' : 'ratings'}</p>
					</div>
					<div>
						<p class="mb-2 text-sm text-muted">Vote distribution</p>
						<dl class="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-3">
							{#each TIERS as tier (tier.label)}
								<div class="flex items-center justify-between gap-2 rounded-lg border border-border px-2 py-1.5"><dt class="rounded-sm px-1.5 py-0.5 text-xs font-bold text-on-tier {tier.color}">{tier.label}</dt><dd class="text-sm tabular-nums">{row.counts[tier.label]}</dd></div>
							{/each}
						</dl>
					</div>
				</li>
			{:else}<li class="py-8 text-center text-muted">No matching members. Try another username.</li>{/each}
		</ul>
	{/if}
</main>
