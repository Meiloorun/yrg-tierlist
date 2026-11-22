<script lang="ts">
	import CommunityLabel from '#lib/components/CommunityLabel.svelte';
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

<main class="mx-auto max-w-form px-5 py-16 sm:py-24">
	<a href="/" class="rounded-sm text-sm text-muted hover:text-accent focus-visible:outline-2 focus-visible:outline-focus">← Back to tierlist</a>
	<div class="mt-8 rounded-2xl border border-border bg-surface p-6 sm:p-8">
		<p class="mb-3 text-xs font-bold tracking-[0.2em] text-accent"><CommunityLabel /></p>
		<h1 class="text-2xl font-bold">Admin login</h1>
		<p class="mt-3 text-sm text-muted">Sign in to manage community members.</p>
		<form method="POST" use:enhance={submit} class="mt-6" aria-busy={pending}>
			<fieldset disabled={pending} class="space-y-4 disabled:opacity-60">
				<div><label for="admin-username" class="mb-2 block text-sm text-secondary">Username</label><input id="admin-username" name="username" value={form?.username ?? ''} required minlength="3" maxlength="64" autocomplete="username" autocapitalize="none" spellcheck="false" class="w-full rounded-lg border border-border bg-canvas px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-focus" /></div>
				<div><label for="admin-password" class="mb-2 block text-sm text-secondary">Password</label><input id="admin-password" name="password" type="password" required maxlength="1024" autocomplete="current-password" class="w-full rounded-lg border border-border bg-canvas px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-focus" /></div>
			</fieldset>
			<p role="alert" class="mt-4 text-sm text-danger-text">{form?.message ?? ''}</p>
			<button type="submit" disabled={pending} class="mt-5 w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50">{pending ? 'Signing in...' : 'Sign in'}</button>
		</form>
	</div>
</main>
