<script lang="ts">
	const tiers = [
		{ label: 'S', color: 'bg-red-300' },
		{ label: 'A', color: 'bg-orange-300' },
		{ label: 'B', color: 'bg-amber-200' },
		{ label: 'C', color: 'bg-lime-200' },
		{ label: 'D', color: 'bg-emerald-200' },
		{ label: 'F', color: 'bg-sky-300' }
	];
</script>

<svelte:head>
	<title>YRG Tierlist</title>
	<meta name="description" content="Rank the YRG community from S to F." />
</svelte:head>

<main class="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-20">
	<header class="mb-10">
		<p class="mb-3 text-sm font-bold tracking-[0.25em] text-lime-300">YRG COMMUNITY</p>
		<h1 class="text-4xl font-black tracking-tight sm:text-6xl">Your community. Your tiers.</h1>
		<p class="mt-4 max-w-xl text-base leading-relaxed text-zinc-400">
			The YRG tierlist is coming soon. Rank community members from S to F and see how your
			picks compare with everyone else.
		</p>
		<a href="/members" class="mt-6 inline-flex rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-semibold text-zinc-100 hover:border-lime-300 hover:text-lime-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-300">Browse members →</a>
	</header>

	<section aria-label="Tierlist preview" class="overflow-hidden rounded-xl border border-zinc-700">
		{#each tiers as tier (tier.label)}
			<div class="flex min-h-20 border-b border-zinc-700 last:border-b-0">
				<h2 class="{tier.color} flex w-20 shrink-0 items-center justify-center text-2xl font-black text-zinc-950">
					<span class="sr-only">Tier </span>{tier.label}
				</h2>
				<div class="flex flex-1 items-center bg-zinc-900/80 px-5">
					<span class="text-sm text-zinc-500">No members yet</span>
				</div>
			</div>
		{/each}
	</section>
	<p class="mt-5 text-sm text-zinc-500">Member rankings and community stats will appear here once voting opens.</p>
</main>
