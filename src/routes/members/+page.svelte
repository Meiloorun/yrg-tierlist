<script lang="ts">
	import CommunityLabel from '#lib/components/CommunityLabel.svelte';
	import { MemberCard } from '#lib';
	import AddMemberDialog from '#lib/components/AddMemberDialog.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let search = $state('');
	let addMemberDialog = $state<AddMemberDialog>();
	let notice = $state('');
	const query = $derived(search.trim().replace(/^@/, '').toLowerCase());
	const sortedMembers = $derived([...data.members].sort((a, b) =>
		(a.twitchUsername ?? a.twitterUsername ?? '').localeCompare(b.twitchUsername ?? b.twitterUsername ?? '')
	));
	const filteredMembers = $derived(sortedMembers.filter((member) =>
		[member.twitchUsername, member.twitterUsername].some((username) => username?.toLowerCase().includes(query))
	));
</script>

<svelte:head>
	<title>Members · YRG Tierlist</title>
	<meta name="description" content="Meet the YRG community and find their Twitch and Twitter profiles." />
</svelte:head>

<main class="mx-auto max-w-page px-5 py-12 sm:px-8 sm:py-20">
	<a href="/" class="inline-flex rounded-sm text-sm text-muted hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus">← Back to tierlist</a>
	<header class="mt-10 mb-8">
		<p class="mb-3 text-sm font-bold tracking-[0.25em] text-accent"><CommunityLabel /></p>
		<div class="flex flex-wrap items-center gap-4">
			<h1 class="text-4xl font-black tracking-tight sm:text-5xl">The members</h1>
			<span class="rounded-full border border-border bg-surface px-3 py-1 text-sm text-secondary">
				{data.members.length} {data.members.length === 1 ? 'member' : 'members'}
			</span>
			{#if data.canAddMembers}
				<button type="button" onclick={() => { notice = ''; addMemberDialog?.open(); }} class="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus sm:ml-auto">+ Add member</button>
			{/if}
		</div>
		<p class="mt-4 text-muted">Take a look at all the streamers, subs, grunts, crumbs and terrorists of Y ORGY.</p>
	<a href="/stats" class="mt-4 inline-flex rounded-lg border border-border px-4 py-2 text-sm font-semibold text-secondary hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-focus">Community stats</a>
	</header>
	<p role="status" class="mb-4 text-sm text-accent">{notice}</p>
	{#if data.canAddMembers}
		<AddMemberDialog bind:this={addMemberDialog} oncreated={(resultMessage) => { search = ''; notice = resultMessage; }} />
	{/if}

	{#if data.members.length > 0}
		<div class="mb-8">
			<label for="member-search" class="mb-2 block text-sm font-medium text-secondary">Search members</label>
			<input
				id="member-search"
				type="search"
				bind:value={search}
				placeholder="Twitch or Twitter username"
				autocomplete="off"
				class="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-content placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:max-w-form"
			/>
			<p role="status" class="mt-3 text-sm text-muted">
				Showing {filteredMembers.length} of {data.members.length} {data.members.length === 1 ? 'member' : 'members'}
			</p>
		</div>
		<ul aria-label="Community members" class="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each filteredMembers as member (member.id)}
				<li class="min-w-0"><MemberCard {member} editable={data.canAddMembers} onupdated={() => { search = ''; notice = 'Member updated.'; }} ondeleted={() => { notice = 'Member deleted.'; }} /></li>
			{/each}
		</ul>
		{#if filteredMembers.length === 0}
			<div class="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
				<h2 class="font-semibold text-content">No matching members</h2>
				<p class="mt-2 text-sm text-muted">Try another username or clear your search.</p>
				<button type="button" onclick={() => { search = ''; }} class="mt-5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus">Clear search</button>
			</div>
		{/if}
	{:else}
		<section class="rounded-2xl border border-dashed border-border px-6 py-16 text-center">
			<h2 class="text-lg font-semibold">The roster is on its way</h2>
			<p class="mt-2 text-sm text-muted">No members have been added yet. Check back soon.</p>
		</section>
	{/if}
</main>
