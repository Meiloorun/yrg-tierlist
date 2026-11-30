<script lang="ts">
	import twitchIcon from '#lib/assets/twitch.svg';
	import twitterIcon from '#lib/assets/twitter.svg';
	let { platform, small = false }: { platform: 'twitch' | 'twitter'; small?: boolean } = $props();
</script>

<span
	aria-hidden="true"
	class="inline-block shrink-0 bg-current align-middle {small ? 'size-3' : 'size-4'}"
	style:mask={`url("${platform === 'twitch' ? twitchIcon : twitterIcon}") center / contain no-repeat`}
></span>
