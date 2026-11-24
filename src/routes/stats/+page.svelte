<script lang="ts">
	import CommunityLabel from '#lib/components/CommunityLabel.svelte';
	import StatsResults from '#lib/components/StatsResults.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Community stats · YRG Tierlist</title>
	<meta name="description" content="See the YRG community's average tiers and vote distributions from submitted tierlists." />
</svelte:head>

<main class="mx-auto max-w-page px-5 py-12 sm:px-8 sm:py-20">
	<nav aria-label="Stats navigation" class="mb-10 flex gap-5 text-sm text-muted">
		<a href="/" class="rounded-sm hover:text-accent focus-visible:outline-2 focus-visible:outline-focus">Back to tierlist</a>
		<a href="/members" class="rounded-sm hover:text-accent focus-visible:outline-2 focus-visible:outline-focus">Browse members</a>
	</nav>
	<header class="mb-8">
		<p class="mb-3 text-sm font-bold tracking-[0.25em] text-accent"><CommunityLabel /></p>
		<h1 class="text-4xl font-black tracking-tight sm:text-5xl">The community's verdict</h1>
		<p class="mt-4 max-w-2xl leading-relaxed text-muted">Average ratings from every browser's latest submission. Updating a tierlist replaces its previous votes.</p>
	</header>

	{#await data.results}
		<section aria-busy="true" class="rounded-2xl border border-border bg-surface p-8 text-center sm:p-12">
			<p role="status" class="text-lg font-semibold text-content">Calculating stats…</p>
			<p class="mt-2 text-sm text-muted">The community ratings will appear here shortly.</p>
		</section>
	{:then result}
		{#if result.ok}
			<StatsResults stats={result.stats} members={result.members} />
		{:else}
			<section class="rounded-2xl border border-border bg-surface p-8">
				<p role="alert" class="text-secondary">Stats are temporarily unavailable. Please try again shortly.</p>
				<a href="/stats" data-sveltekit-reload class="mt-4 inline-flex rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-focus">Try again</a>
			</section>
		{/if}
	{/await}
</main>