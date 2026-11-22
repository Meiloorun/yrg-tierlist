<script lang="ts">
	import CommunityLabel from '#lib/components/CommunityLabel.svelte';
	import { enhance, type SubmitFunction } from '$app/forms';
	import PlatformIcon from './PlatformIcon.svelte';

	let { oncreated }: { oncreated?: (notice: string) => void } = $props();
	let dialog: HTMLDialogElement;
	let form: HTMLFormElement;
	let twitchInput: HTMLInputElement;
	let pending = $state(false);
	let message = $state('');

	export function open() {
		if (pending) return;
		message = '';
		form.reset();
		dialog.showModal();
		twitchInput.focus();
	}

	const submit: SubmitFunction = ({ formData, cancel }) => {
		message = '';
		if (!String(formData.get('twitchUsername') ?? '').trim() &&
			!String(formData.get('twitterUsername') ?? '').trim()) {
			message = 'Enter at least one Twitch or Twitter username.';
			twitchInput.focus();
			cancel();
			return;
		}
		if (pending) { cancel(); return; }
		pending = true;
		return async ({ result, update }) => {
			try {
				if (result.type === 'success') {
					await update({ reset: true, invalidateAll: true });
					dialog.close();
					oncreated?.(typeof result.data?.message === 'string' ? result.data.message : 'Member added.');
				} else if (result.type === 'failure') {
					message = typeof result.data?.message === 'string' ? result.data.message : 'Unable to add the member. Please try again.';
				} else if (result.type === 'redirect') {
					await update();
				} else {
					message = 'Unable to add the member. Please try again.';
				}
			} finally {
				pending = false;
			}
		};
	};
</script>

<dialog
	bind:this={dialog}
	aria-labelledby="add-member-title"
	aria-describedby="add-member-description"
	oncancel={(event) => { if (pending) event.preventDefault(); }}
	class="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-form overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-content shadow-2xl backdrop:bg-backdrop/75 backdrop:backdrop-blur-sm"
>
	<div class="p-6 sm:p-8">
		<div class="flex items-start justify-between gap-4">
			<div>
				<p class="mb-2 text-xs font-bold tracking-[0.2em] text-accent"><CommunityLabel /></p>
				<h2 id="add-member-title" class="text-2xl font-bold tracking-tight">Add a member</h2>
			</div>
			<button type="button" aria-label="Close add member" disabled={pending} onclick={() => dialog.close()} class="rounded-lg p-2 text-muted hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-40">
				<svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" d="m6 6 12 12M6 18 18 6" /></svg>
			</button>
		</div>
		<p id="add-member-description" class="mt-3 text-sm leading-relaxed text-muted">Enter a Twitch username, a Twitter username, or both.</p>

		<form bind:this={form} method="POST" action="/members?/create" use:enhance={submit} class="mt-6" aria-busy={pending}>
			<fieldset disabled={pending} class="space-y-4 disabled:opacity-60">
				<div>
					<label for="new-twitch-username" class="mb-2 flex items-center gap-2 text-sm font-medium text-twitch"><PlatformIcon platform="twitch" /> Twitch username</label>
					<input bind:this={twitchInput} id="new-twitch-username" name="twitchUsername" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" pattern="@?[A-Za-z0-9_]+" title="Use a username, with an optional @ prefix." placeholder="@username" aria-describedby="add-member-error" class="w-full rounded-xl border border-border bg-canvas px-4 py-3 text-sm placeholder:text-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-twitch" />
				</div>
				<div>
					<label for="new-twitter-username" class="mb-2 flex items-center gap-2 text-sm font-medium text-twitter"><PlatformIcon platform="twitter" /> Twitter username</label>
					<input id="new-twitter-username" name="twitterUsername" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" pattern="@?[A-Za-z0-9_]+" title="Use a username, with an optional @ prefix." placeholder="@username" aria-describedby="add-member-error" class="w-full rounded-xl border border-border bg-canvas px-4 py-3 text-sm placeholder:text-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-twitter" />
				</div>
			</fieldset>
			<div id="add-member-error" role="alert" class="mt-4 text-sm text-danger-text">{message}</div>
			<p role="status" class="mt-2 text-xs text-muted">{pending ? 'Adding member and loading profile pictures...' : ''}</p>
			<div class="mt-6 flex justify-end gap-3">
				<button type="button" disabled={pending} onclick={() => dialog.close()} class="rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-secondary hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-40">Cancel</button>
				<button type="submit" disabled={pending} class="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-wait disabled:opacity-60">{pending ? 'Adding…' : 'Add member'}</button>
			</div>
		</form>
	</div>
</dialog>
