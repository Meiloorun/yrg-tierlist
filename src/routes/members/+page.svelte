<script lang="ts">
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

<main class="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-20">
	<a href="/" class="inline-flex rounded text-sm text-zinc-400 hover:text-lime-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-300">← Back to tierlist</a>
	<header class="mt-10 mb-8">
		<p class="mb-3 text-sm font-bold tracking-[0.25em] text-lime-300">YRG COMMUNITY</p>
		<div class="flex flex-wrap items-center gap-4">
			<h1 class="text-4xl font-black tracking-tight sm:text-5xl">The members</h1>
			<span class="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-sm text-zinc-300">
				{data.members.length} {data.members.length === 1 ? 'member' : 'members'}
			</span>
			{#if data.canAddMembers}
				<button type="button" onclick={() => { notice = ''; addMemberDialog?.open(); }} class="rounded-lg bg-lime-300 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-300 sm:ml-auto">+ Add member</button>
			{/if}
		</div>
		<p class="mt-4 text-zinc-400">Find familiar faces and check out their profiles.</p>
	</header>
	<p role="status" class="mb-4 text-sm text-lime-300">{notice}</p>
	{#if data.canAddMembers}
		<AddMemberDialog bind:this={addMemberDialog} oncreated={(resultMessage) => { search = ''; notice = resultMessage; }} />
	{/if}

	{#if data.members.length > 0}
		<div class="mb-8">
			<label for="member-search" class="mb-2 block text-sm font-medium text-zinc-300">Search members</label>
			<input
				id="member-search"
				type="search"
				bind:value={search}
				placeholder="Twitch or Twitter username"
				autocomplete="off"
				class="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 sm:max-w-md"
			/>
			<p role="status" class="mt-3 text-sm text-zinc-400">
				Showing {filteredMembers.length} of {data.members.length} {data.members.length === 1 ? 'member' : 'members'}
			</p>
		</div>
		<ul aria-label="Community members" class="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each filteredMembers as member (member.id)}
				<li class="min-w-0"><MemberCard {member} editable={data.canAddMembers} onupdated={() => { search = ''; notice = 'Member updated.'; }} ondeleted={() => { notice = 'Member deleted.'; }} /></li>
			{/each}
		</ul>
		{#if filteredMembers.length === 0}
			<div class="rounded-2xl border border-dashed border-zinc-700 px-6 py-12 text-center">
				<h2 class="font-semibold text-zinc-200">No matching members</h2>
				<p class="mt-2 text-sm text-zinc-400">Try another username or clear your search.</p>
				<button type="button" onclick={() => { search = ''; }} class="mt-5 rounded-lg bg-lime-300 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-300">Clear search</button>
			</div>
		{/if}
	{:else}
		<section class="rounded-2xl border border-dashed border-zinc-700 px-6 py-16 text-center">
			<h2 class="text-lg font-semibold">The roster is on its way</h2>
			<p class="mt-2 text-sm text-zinc-400">No members have been added yet. Check back soon.</p>
		</section>
	{/if}
</main>
