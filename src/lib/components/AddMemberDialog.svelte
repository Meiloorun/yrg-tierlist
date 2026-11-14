<script lang="ts">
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
	class="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-900 p-0 text-zinc-100 shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
>
	<div class="p-6 sm:p-8">
		<div class="flex items-start justify-between gap-4">
			<div>
				<p class="mb-2 text-xs font-bold tracking-[0.2em] text-lime-300">YRG COMMUNITY</p>
				<h2 id="add-member-title" class="text-2xl font-bold tracking-tight">Add a member</h2>
			</div>
			<button type="button" aria-label="Close add member" disabled={pending} onclick={() => dialog.close()} class="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white focus-visible:outline-2 focus-visible:outline-lime-300 disabled:opacity-40">
				<svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" d="m6 6 12 12M6 18 18 6" /></svg>
			</button>
		</div>
		<p id="add-member-description" class="mt-3 text-sm leading-relaxed text-zinc-400">Enter a Twitch username, a Twitter username, or both.</p>

		<form bind:this={form} method="POST" action="/members?/create" use:enhance={submit} class="mt-6" aria-busy={pending}>
			<fieldset disabled={pending} class="space-y-4 disabled:opacity-60">
				<div>
					<label for="new-twitch-username" class="mb-2 flex items-center gap-2 text-sm font-medium text-violet-300"><PlatformIcon platform="twitch" /> Twitch username</label>
					<input bind:this={twitchInput} id="new-twitch-username" name="twitchUsername" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" pattern="@?[A-Za-z0-9_]+" title="Use a username, with an optional @ prefix." placeholder="@username" aria-describedby="add-member-error" class="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm placeholder:text-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300" />
				</div>
				<div>
					<label for="new-twitter-username" class="mb-2 flex items-center gap-2 text-sm font-medium text-sky-300"><PlatformIcon platform="twitter" /> Twitter username</label>
					<input id="new-twitter-username" name="twitterUsername" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" pattern="@?[A-Za-z0-9_]+" title="Use a username, with an optional @ prefix." placeholder="@username" aria-describedby="add-member-error" class="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm placeholder:text-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300" />
				</div>
			</fieldset>
			<div id="add-member-error" role="alert" class="mt-4 text-sm text-red-300">{message}</div>
			<p role="status" class="mt-2 text-xs text-zinc-400">{pending ? 'Adding member and loading profile pictures...' : ''}</p>
			<div class="mt-6 flex justify-end gap-3">
				<button type="button" disabled={pending} onclick={() => dialog.close()} class="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 disabled:opacity-40">Cancel</button>
				<button type="submit" disabled={pending} class="rounded-lg bg-lime-300 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 disabled:cursor-wait disabled:opacity-60">{pending ? 'Adding…' : 'Add member'}</button>
			</div>
		</form>
	</div>
</dialog>
