<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{#if data.admin}
	<div class="border-b border-lime-300/20 bg-lime-300/5">
		<div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm sm:px-8">
			<p class="text-lime-300">Admin <span class="text-zinc-300">· {data.admin.username}</span></p>
			<div class="flex items-center gap-4">
				<a href="/members" class="rounded text-zinc-300 hover:text-lime-300 focus-visible:outline-2 focus-visible:outline-lime-300">Manage members</a>
				<form method="POST" action="/admin/logout"><button type="submit" class="rounded text-zinc-400 hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-lime-300">Sign out</button></form>
			</div>
		</div>
	</div>
{/if}
{@render children()}
