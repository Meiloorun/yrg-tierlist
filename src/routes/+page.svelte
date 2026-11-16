<script lang="ts">
	import TierList from '#lib/components/TierList.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>YRG Tierlist</title>
	<meta name="description" content="Rank the YRG community from S to F." />
</svelte:head>

<main class="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-20">
	<header class="mb-10">
		<p class="mb-3 text-sm font-bold tracking-[0.25em] text-lime-300">YRG COMMUNITY</p>
		<h1 class="text-4xl font-black tracking-tight sm:text-6xl">Your community. Your tiers.</h1>
		<p class="mt-4 max-w-xl text-base leading-relaxed text-zinc-400">Place community members from S to F. Move them around until your tierlist feels right.</p>
		<a href="/members" class="mt-6 inline-flex rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-semibold text-zinc-100 hover:border-lime-300 hover:text-lime-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-300">Browse members →</a>
	</header>
	<TierList members={data.members} submission={data.submission} />
	<footer class="mt-8 text-xs text-zinc-500"><a href="https://unavatar.io" class="rounded hover:text-zinc-300 focus-visible:outline-2 focus-visible:outline-lime-300">Avatars provided by Unavatar</a></footer>
</main>
