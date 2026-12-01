<script lang="ts">
	import { tick } from 'svelte';
	import { TIERS, type Tier } from '#lib/tierlist.ts';
	import ProfileAvatar from './ProfileAvatar.svelte';
	import PlatformIcon from './PlatformIcon.svelte';
	import type { CardMember } from './MemberCard.svelte';

	let { member, selected = false, dragging = false, disabled = false, currentTier, onplace, onreorder, canMoveEarlier = false, canMoveLater = false, onselect, ondragstart, ondragend }: {
		member: CardMember;
		selected?: boolean;
		dragging?: boolean;
		disabled?: boolean;
		currentTier?: Tier;
		onplace: (tier: Tier | 'pool') => void;
		onreorder?: (direction: -1 | 1) => void;
		canMoveEarlier?: boolean;
		canMoveLater?: boolean;
		onselect: () => void;
		ondragstart: (event: DragEvent) => void;
		ondragend: () => void;
	} = $props();
	const profiles = $derived(([
		{ platform: 'twitch', username: member.twitchUsername, imageUrl: member.twitchProfileImageUrl },
		{ platform: 'twitter', username: member.twitterUsername, imageUrl: member.twitterProfileImageUrl }
	] as const).filter((profile) => profile.username));
	const description = $derived(profiles.map((profile) => `${profile.platform === 'twitch' ? 'Twitch' : 'Twitter'}: @${profile.username}`).join(' and '));
	let trigger: HTMLButtonElement;
	let menu: HTMLDivElement;
	const menuId = $derived(`placement-${member.id}`);

	function positionMenu() {
		if (!trigger || !menu?.matches(':popover-open')) return;
		const rect = trigger.getBoundingClientRect();
		const gap = 8;
		const left = Math.max(gap, Math.min(rect.left, window.innerWidth - menu.offsetWidth - gap));
		const below = rect.bottom + gap;
		const top = below + menu.offsetHeight <= window.innerHeight - gap
			? below : Math.max(gap, rect.top - menu.offsetHeight - gap);
		menu.style.left = `${left}px`;
		menu.style.top = `${top}px`;
	}

	$effect(() => {
		if (!menu) return;
		if (selected && !disabled) {
			menu.showPopover();
			positionMenu();
			const firstChoice = menu.querySelector<HTMLButtonElement>('button[aria-pressed="true"]') ?? menu.querySelector<HTMLButtonElement>('button');
			firstChoice?.focus({ preventScroll: true });
			window.addEventListener('resize', positionMenu);
			window.addEventListener('scroll', positionMenu, { capture: true, passive: true });
			return () => {
				window.removeEventListener('resize', positionMenu);
				window.removeEventListener('scroll', positionMenu, true);
			};
		} else if (menu.matches(':popover-open')) menu.hidePopover();
	});

	async function chooseTier(tier: Tier | 'pool') {
		if (disabled) return;
		onplace(tier);
		await tick();
		// Moving between tiers recreates the tile. Return keyboard focus to it.
		document.querySelector<HTMLButtonElement>(`button[data-member-id="${member.id}"]`)?.focus({ preventScroll: true });
	}

	async function changeOrder(direction: -1 | 1) {
		if (disabled) return;
		onreorder?.(direction);
		await tick();
		trigger?.focus({ preventScroll: true });
	}
</script>

<button
	bind:this={trigger}
	type="button"
	draggable={!disabled}
	{disabled}
	data-member-id={member.id}
	aria-pressed={selected}
	aria-expanded={selected}
	aria-haspopup="dialog"
	aria-controls={menuId}
	aria-label={`Select ${description || 'member'} to place in a tier`}
	title={description}
	onclick={onselect}
	{ondragstart}
	{ondragend}
	class="flex w-max max-w-full shrink-0 cursor-grab select-none items-center justify-center gap-1.5 rounded-xl border bg-surface px-2 py-2.5 shadow-sm hover:border-accent active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus {profiles.length === 2 ? 'min-w-48' : 'min-w-32'} {selected ? 'border-accent ring-1 ring-accent' : 'border-border'} {dragging ? 'opacity-40' : ''}"
>
	{#if member.twitchUsername}
		<ProfileAvatar platform="twitch" username={member.twitchUsername} imageUrl={member.twitchProfileImageUrl} compact />
	{/if}
	{#if profiles.length}
		<span class="flex min-w-0 flex-1 flex-col text-xs leading-4 font-semibold text-content">
			{#if member.twitchUsername}
				<span class="block break-all text-left">@{member.twitchUsername}</span>
			{/if}
			{#if member.twitterUsername}
				<span class="block break-all text-right">@{member.twitterUsername}</span>
			{/if}
		</span>
	{:else}
		<span class="text-xs text-muted">Unknown member</span>
	{/if}
	{#if member.twitterUsername}
		<ProfileAvatar platform="twitter" username={member.twitterUsername} imageUrl={member.twitterProfileImageUrl} compact />
	{/if}
</button>

<div
	bind:this={menu}
	id={menuId}
	popover="auto"
	role="dialog"
	aria-label={`Place ${description || 'member'} in a tier`}
	ontoggle={(event) => { if (event.newState === 'closed' && selected) onselect(); }}
	class="fixed m-0 w-60 max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-xl border border-border bg-surface p-3 text-content shadow-2xl"
>
	<p class="mb-3 text-sm font-semibold">Move to a tier</p>
	<div class="grid grid-cols-3 gap-2">
		{#each TIERS as tier (tier.label)}
			<button type="button" disabled={disabled} aria-label={`Move to ${tier.label} tier`} aria-pressed={currentTier === tier.label} onclick={() => chooseTier(tier.label)} class="min-h-11 rounded-lg px-3 py-2 font-bold text-on-tier focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus {tier.color} {currentTier === tier.label ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface' : ''}">{tier.label}</button>
		{/each}
	</div>
	{#if currentTier}
		{#if onreorder}
			<div class="mt-3 grid grid-cols-2 gap-2">
				<button type="button" disabled={disabled || !canMoveEarlier} onclick={() => changeOrder(-1)} class="min-h-11 rounded-lg border border-border px-2 py-2 text-sm hover:bg-raised focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-40">Move earlier</button>
				<button type="button" disabled={disabled || !canMoveLater} onclick={() => changeOrder(1)} class="min-h-11 rounded-lg border border-border px-2 py-2 text-sm hover:bg-raised focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-40">Move later</button>
			</div>
		{/if}
		<button type="button" disabled={disabled} onclick={() => chooseTier('pool')} class="mt-3 min-h-11 w-full rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-raised focus-visible:outline-2 focus-visible:outline-focus">Return to member pool</button>
	{/if}
	{#if profiles.length}
		<div class="mt-3 grid gap-2 border-t border-border pt-3">
			{#each profiles as profile (profile.platform)}
				{@const label = profile.platform === 'twitch' ? 'Twitch' : 'Twitter'}
				{@const handle = (profile.username ?? '').trim().replace(/^@/, '')}
				<a
					href={`${profile.platform === 'twitch' ? 'https://www.twitch.tv/' : 'https://x.com/'}${encodeURIComponent(handle)}`}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={`Open ${handle} on ${label} (opens in a new tab)`}
					class="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-raised focus-visible:outline-2 focus-visible:outline-focus {profile.platform === 'twitch' ? 'text-twitch' : 'text-twitter'}"
				>
					<PlatformIcon platform={profile.platform} />
					Open {label}
				</a>
			{/each}
		</div>
	{/if}
</div>
