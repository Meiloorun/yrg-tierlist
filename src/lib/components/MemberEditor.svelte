<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { onMount } from 'svelte';
	import PlatformIcon from './PlatformIcon.svelte';
	import type { CardMember } from './MemberCard.svelte';

	let { member, oncancel, onsaved }: {
		member: CardMember;
		oncancel: () => void;
		onsaved: () => void;
	} = $props();
	let firstInput: HTMLInputElement;
	let pending = $state(false);
	let message = $state('');
	onMount(() => firstInput.focus());

	const submit: SubmitFunction = ({ formData, cancel }) => {
		message = '';
		if (pending) { cancel(); return; }
		if (!String(formData.get('twitchUsername') ?? '').trim() && !String(formData.get('twitterUsername') ?? '').trim()) {
			message = 'Keep at least one Twitch or Twitter username.';
			cancel();
			return;
		}
		pending = true;
		return async ({ result, update }) => {
			try {
				if (result.type === 'success') {
					await update({ reset: false, invalidateAll: true });
					onsaved();
				} else if (result.type === 'failure') {
					message = typeof result.data?.message === 'string' ? result.data.message : 'Unable to update the member. Please try again.';
				} else if (result.type === 'redirect') {
					await update();
				} else {
					message = 'Unable to update the member. Please try again.';
				}
			} finally {
				pending = false;
			}
		};
	};
</script>

<form method="POST" action="/members?/update" use:enhance={submit} aria-label="Edit member usernames" aria-busy={pending} class="p-2">
	<input type="hidden" name="id" value={member.id} />
	<fieldset disabled={pending} class="grid grid-cols-2 gap-3 disabled:opacity-60">
		<div class="min-w-0">
			<label for={`edit-twitch-${member.id}`} class="mb-2 flex items-center gap-1.5 text-xs text-violet-300"><PlatformIcon platform="twitch" /> Twitch</label>
			<input bind:this={firstInput} id={`edit-twitch-${member.id}`} name="twitchUsername" value={member.twitchUsername ?? ''} placeholder="@username" autocomplete="off" autocapitalize="none" spellcheck="false" pattern="@?[A-Za-z0-9_]+" title="Use a username, with an optional @ prefix." aria-describedby={`edit-error-${member.id}`} class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-2 text-xs focus-visible:outline-2 focus-visible:outline-violet-300" />
		</div>
		<div class="min-w-0">
			<label for={`edit-twitter-${member.id}`} class="mb-2 flex items-center gap-1.5 text-xs text-sky-300"><PlatformIcon platform="twitter" /> Twitter</label>
			<input id={`edit-twitter-${member.id}`} name="twitterUsername" value={member.twitterUsername ?? ''} placeholder="@username" autocomplete="off" autocapitalize="none" spellcheck="false" pattern="@?[A-Za-z0-9_]+" title="Use a username, with an optional @ prefix." aria-describedby={`edit-error-${member.id}`} class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-2 text-xs focus-visible:outline-2 focus-visible:outline-sky-300" />
		</div>
	</fieldset>
	<p id={`edit-error-${member.id}`} role="alert" class="mt-2 text-xs text-red-300">{message}</p>
	<div class="mt-3 flex justify-end gap-2">
		<button type="button" disabled={pending} onclick={oncancel} class="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-lime-300 disabled:opacity-50">Cancel</button>
		<button type="submit" disabled={pending} class="rounded-lg bg-lime-300 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-lime-300 disabled:cursor-wait disabled:opacity-50">{pending ? 'Saving…' : 'Save'}</button>
	</div>
</form>
