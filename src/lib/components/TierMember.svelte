<script lang="ts">
	import ProfileAvatar from './ProfileAvatar.svelte';
	import type { CardMember } from './MemberCard.svelte';

	let { member, selected = false, dragging = false, disabled = false, onselect, ondragstart, ondragend }: {
		member: CardMember;
		selected?: boolean;
		dragging?: boolean;
		disabled?: boolean;
		onselect: () => void;
		ondragstart: (event: DragEvent) => void;
		ondragend: () => void;
	} = $props();
	const profiles = $derived(([
		{ platform: 'twitch', username: member.twitchUsername, imageUrl: member.twitchProfileImageUrl },
		{ platform: 'twitter', username: member.twitterUsername, imageUrl: member.twitterProfileImageUrl }
	] as const).filter((profile) => profile.username));
	const description = $derived(profiles.map((profile) => `${profile.platform === 'twitch' ? 'Twitch' : 'Twitter'}: @${profile.username}`).join(' and '));
</script>

<button
	type="button"
	draggable={!disabled}
	{disabled}
	data-member-id={member.id}
	aria-pressed={selected}
	aria-label={`Select ${description || 'member'} to place in a tier`}
	title={description}
	onclick={onselect}
	{ondragstart}
	{ondragend}
	class="flex w-max max-w-full shrink-0 cursor-grab select-none items-center justify-center gap-1.5 rounded-xl border bg-zinc-900 px-2 py-2.5 shadow-sm hover:border-lime-300 active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 {profiles.length === 2 ? 'min-w-48' : 'min-w-32'} {selected ? 'border-lime-300 ring-1 ring-lime-300' : 'border-zinc-700'} {dragging ? 'opacity-40' : ''}"
>
	{#if member.twitchUsername}
		<ProfileAvatar platform="twitch" username={member.twitchUsername} imageUrl={member.twitchProfileImageUrl} compact />
	{/if}
	{#if profiles.length}
		<span class="flex min-w-0 flex-1 flex-col text-xs leading-4 font-semibold text-zinc-100">
			{#if member.twitchUsername}
				<span class="block break-all text-left">@{member.twitchUsername}</span>
			{/if}
			{#if member.twitterUsername}
				<span class="block break-all text-right">@{member.twitterUsername}</span>
			{/if}
		</span>
	{:else}
		<span class="text-xs text-zinc-400">Unknown member</span>
	{/if}
	{#if member.twitterUsername}
		<ProfileAvatar platform="twitter" username={member.twitterUsername} imageUrl={member.twitterProfileImageUrl} compact />
	{/if}
</button>
