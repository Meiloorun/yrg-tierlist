<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import type { PageProps } from './$types';
	let { form }: PageProps = $props();
	let pending = $state(false);
	const submit: SubmitFunction = ({ cancel }) => {
		if (pending) { cancel(); return; }
		pending = true;
		return async ({ update }) => {
			try { await update({ reset: false }); }
			finally { pending = false; }
		};
	};
</script>

<svelte:head><title>Admin login · YRG Tierlist</title><meta name="robots" content="noindex" /></svelte:head>

<main class="mx-auto max-w-md px-5 py-16 sm:py-24">
	<a href="/" class="rounded text-sm text-zinc-400 hover:text-lime-300 focus-visible:outline-2 focus-visible:outline-lime-300">← Back to tierlist</a>
	<div class="mt-8 rounded-2xl border border-zinc-700 bg-zinc-900 p-6 sm:p-8">
		<p class="mb-3 text-xs font-bold tracking-[0.2em] text-lime-300">YRG COMMUNITY</p>
		<h1 class="text-2xl font-bold">Admin login</h1>
		<p class="mt-3 text-sm text-zinc-400">Sign in to manage community members.</p>
		<form method="POST" use:enhance={submit} class="mt-6" aria-busy={pending}>
			<fieldset disabled={pending} class="space-y-4 disabled:opacity-60">
				<div><label for="admin-username" class="mb-2 block text-sm text-zinc-300">Username</label><input id="admin-username" name="username" value={form?.username ?? ''} required minlength="3" maxlength="64" autocomplete="username" autocapitalize="none" spellcheck="false" class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-lime-300" /></div>
				<div><label for="admin-password" class="mb-2 block text-sm text-zinc-300">Password</label><input id="admin-password" name="password" type="password" required maxlength="1024" autocomplete="current-password" class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-lime-300" /></div>
			</fieldset>
			<p role="alert" class="mt-4 text-sm text-red-300">{form?.message ?? ''}</p>
			<button type="submit" disabled={pending} class="mt-5 w-full rounded-lg bg-lime-300 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 disabled:opacity-50">{pending ? 'Signing in...' : 'Sign in'}</button>
		</form>
	</div>
</main>
