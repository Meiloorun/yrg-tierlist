<script lang="ts">
	import CommunityLabel from '#lib/components/CommunityLabel.svelte';
</script>

<svelte:head>
	<title>Members unavailable · YRG Tierlist</title>
</svelte:head>

<main class="mx-auto max-w-page px-5 py-20 sm:px-8">
	<p class="mb-3 text-sm font-bold tracking-[0.25em] text-accent"><CommunityLabel /></p>
	<h1 class="text-3xl font-black tracking-tight">We couldn't load the members</h1>
	<p class="mt-4 text-muted">The roster is temporarily unavailable. Please try again shortly.</p>
	<div class="mt-8 flex flex-wrap gap-5">
		<a href="/members" data-sveltekit-reload class="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus">Try again</a>
		<a href="/" class="self-center rounded-sm text-sm text-secondary hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus">Back to tierlist</a>
	</div>
</main>
