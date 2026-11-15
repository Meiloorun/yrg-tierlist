<script lang="ts">
	import SocialProfile from './SocialProfile.svelte';
	import MemberEditor from './MemberEditor.svelte';

	// Matches database rows without importing server-only code into the browser.
	export type CardMember = {
		id: string;
		twitchUsername: string | null;
		twitterUsername: string | null;
		twitchProfileImageUrl?: string | null;
		twitterProfileImageUrl?: string | null;
	};

	let {
		member,
		twitchProfileImageUrl = null,
		twitterProfileImageUrl = null,
		editable = false,
		onupdated,
		ondeleted,
		class: className = ''
	}: {
		member: CardMember;
		twitchProfileImageUrl?: string | null;
		twitterProfileImageUrl?: string | null;
		editable?: boolean;
		onupdated?: () => void;
		ondeleted?: () => void;
		class?: string;
	} = $props();
	let editing = $state(false);
</script>

<article
	aria-label={`Member profiles: ${member.twitchUsername ?? member.twitterUsername ?? 'Unknown member'}`}
	data-member-id={member.id}
	class="min-w-0 rounded-2xl border border-zinc-700/80 bg-zinc-900 p-2 shadow-sm {className}"
>
	{#if editing && editable}
		<MemberEditor {member} {twitchProfileImageUrl} {twitterProfileImageUrl} {ondeleted} oncancel={() => { editing = false; }} onsaved={() => { editing = false; onupdated?.(); }} />
	{:else}
		<div class={member.twitchUsername && member.twitterUsername ? 'grid grid-cols-2 divide-x divide-zinc-800' : 'flex justify-center'}>
			{#if member.twitchUsername}
				<SocialProfile platform="twitch" username={member.twitchUsername} imageUrl={twitchProfileImageUrl ?? member.twitchProfileImageUrl} compact />
			{/if}
			{#if member.twitterUsername}
				<SocialProfile platform="twitter" username={member.twitterUsername} imageUrl={twitterProfileImageUrl ?? member.twitterProfileImageUrl} compact />
			{/if}
			{#if !member.twitchUsername && !member.twitterUsername}
				<p class="p-2 text-xs text-zinc-400">No linked profiles.</p>
			{/if}
		</div>
		{#if editable}
			<div class="mt-1 flex justify-end border-t border-zinc-800 px-1 pt-1">
				<button type="button" aria-label={`Edit ${member.twitchUsername ?? member.twitterUsername ?? 'member'}`} onclick={() => { editing = true; }} class="flex items-center gap-1 rounded px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-lime-300 focus-visible:outline-2 focus-visible:outline-lime-300">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="size-3" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m16 4 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z" /></svg>
					Edit
				</button>
			</div>
		{/if}
	{/if}
</article>
