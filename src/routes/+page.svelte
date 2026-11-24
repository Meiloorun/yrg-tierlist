<script lang="ts">
	import CommunityLabel from '#lib/components/CommunityLabel.svelte';
	import TierList from '#lib/components/TierList.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>YRG Tierlist</title>
	<meta name="description" content="Rank the YRG community from S to F." />
</svelte:head>

<main class="mx-auto max-w-page px-5 py-12 sm:px-8 sm:py-20">
	<header class="mb-10">
		<p class="mb-3 text-sm font-bold tracking-[0.25em] text-accent"><CommunityLabel /></p>
		<h1 class="text-4xl font-black tracking-tight sm:text-6xl">The Ultimate YRG Community Tierlist</h1>
		<p class="mt-4 max-w-xl text-base leading-relaxed text-muted">Rank the comm, finally including twitch chatters.</p>
		<a href="/members" class="mt-6 inline-flex rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-content hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus">Browse members →</a>
	<a href="/stats" class="ml-3 mt-4 inline-flex rounded-lg border border-border px-4 py-2 text-sm font-semibold text-secondary hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-focus">Community stats</a>
	</header>
	<TierList members={data.members} submission={data.submission} />
	<footer class="mt-8 flex flex-wrap gap-x-4 gap-y-2 text-xs text-subtle">
		<a href="https://decapi.me" class="rounded-sm hover:text-secondary focus-visible:outline-2 focus-visible:outline-focus">Twitch avatars via DecAPI</a>
		<a href="https://unavatar.io" class="rounded-sm hover:text-secondary focus-visible:outline-2 focus-visible:outline-focus">Twitter avatars via Unavatar</a>
	</footer>
</main>
