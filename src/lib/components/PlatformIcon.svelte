<script lang="ts">
	import twitchIcon from '#lib/assets/twitch.svg';
	import twitterIcon from '#lib/assets/twitter.svg';
	let { platform }: { platform: 'twitch' | 'twitter' } = $props();
</script>

<span
	aria-hidden="true"
	class="size-4 shrink-0 bg-current"
	style:mask={`url("${platform === 'twitch' ? twitchIcon : twitterIcon}") center / contain no-repeat`}
></span>
