<script lang="ts">
	import PlatformIcon from './PlatformIcon.svelte';

	let { platform, username = '', imageUrl = null, compact = false, alt = '' }: {
		platform: 'twitch' | 'twitter';
		username?: string | null;
		imageUrl?: string | null;
		compact?: boolean;
		alt?: string;
	} = $props();
	let failedImageUrl = $state<string | null>(null);
	const initials = $derived(username?.replace(/^@/, '').slice(0, 2).toUpperCase() || '?');
</script>

<div class="relative shrink-0">
	<div class="flex items-center justify-center overflow-hidden rounded-full border border-overlay/10 bg-raised font-bold text-secondary {compact ? 'size-8 text-caption' : 'size-12 text-sm'}">
		{#if imageUrl && failedImageUrl !== imageUrl}
			<img src={imageUrl} {alt} draggable="false" width={compact ? 32 : 48} height={compact ? 32 : 48} loading="lazy" decoding="async" class="size-full object-cover" onerror={() => { failedImageUrl = imageUrl; }} />
		{:else}
			<span role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>{initials}</span>
		{/if}
	</div>
	<span class="absolute -right-1 -bottom-1 inline-flex items-center justify-center rounded-md border border-border bg-surface leading-none {compact ? 'p-0.5' : 'p-1'} {platform === 'twitch' ? 'text-twitch' : 'text-twitter'}">
		<PlatformIcon {platform} small />
	</span>
</div>
