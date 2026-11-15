<script lang="ts">
	import ProfileAvatar from './ProfileAvatar.svelte';

	let { platform, username, imageUrl = null, compact = false }: {
		platform: 'twitch' | 'twitter';
		username: string;
		imageUrl?: string | null;
		compact?: boolean;
	} = $props();

	const handle = $derived(username.trim().replace(/^@/, ''));
	const label = $derived(platform === 'twitch' ? 'Twitch' : 'Twitter');
	const href = $derived(`${platform === 'twitch' ? 'https://www.twitch.tv/' : 'https://x.com/'}${encodeURIComponent(handle)}`);
	const accent = $derived(platform === 'twitch' ? 'text-violet-300' : 'text-sky-300');
</script>

<a
	{href}
	target="_blank"
	rel="noopener noreferrer"
	aria-label={`${handle} on ${label} (opens in a new tab)`}
	class="group flex min-w-0 items-center rounded-xl transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 motion-reduce:transition-none {compact ? 'gap-2 p-2' : 'gap-3 p-3'}"
>
	<ProfileAvatar {platform} username={handle} {imageUrl} {compact} />
	<div class="min-w-0 flex-1">
		<p class="{accent} mb-0.5 font-medium {compact ? 'text-[10px]' : 'text-xs'}">{label}</p>
		<p class="truncate font-semibold text-zinc-100 {compact ? 'text-xs' : 'text-sm'}" title={`@${handle}`}>@{handle}</p>
	</div>
	{#if !compact}
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="size-4 shrink-0 text-zinc-500 group-hover:text-zinc-300" aria-hidden="true">
		<path stroke-linecap="round" stroke-linejoin="round" d="M8 5h11v11M19 5 5 19" />
	</svg>
	{/if}
</a>
