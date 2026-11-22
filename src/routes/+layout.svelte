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
	<div class="border-b border-accent/20 bg-accent/5">
		<div class="mx-auto flex max-w-page flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm sm:px-8">
			<p class="text-accent">Admin <span class="text-secondary">· {data.admin.username}</span></p>
			<div class="flex items-center gap-4">
				<a href="/members" class="rounded-sm text-secondary hover:text-accent focus-visible:outline-2 focus-visible:outline-focus">Manage members</a>
				<form method="POST" action="/admin/logout"><button type="submit" class="rounded-sm text-muted hover:text-content focus-visible:outline-2 focus-visible:outline-focus">Sign out</button></form>
			</div>
		</div>
	</div>
{/if}
{@render children()}
