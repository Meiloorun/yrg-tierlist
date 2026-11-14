<script lang="ts">
	import { deserialize, enhance, type SubmitFunction } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { onMount, untrack } from 'svelte';
	import PlatformIcon from './PlatformIcon.svelte';
	import type { CardMember } from './MemberCard.svelte';

	type Platform = 'twitch' | 'twitter';
	const platforms = ['twitch', 'twitter'] as const;
	let { member, oncancel, onsaved }: {
		member: CardMember;
		oncancel: () => void;
		onsaved: () => void;
	} = $props();
	let firstInput = $state<HTMLInputElement>();
	let drafts = $state(untrack(() => ({ twitch: member.twitchUsername ?? '', twitter: member.twitterUsername ?? '' })));
	let pending = $state(false);
	let picturePending = $state<Platform | null>(null);
	let pictureFeedback = $state({ twitch: { message: '', error: false }, twitter: { message: '', error: false } });
	let message = $state('');
	const busy = $derived(pending || picturePending !== null);
	onMount(() => firstInput?.focus());

	async function updatePicture(platform: Platform) {
		if (busy) return;
		const username = platform === 'twitch' ? member.twitchUsername : member.twitterUsername;
		if (!username || drafts[platform].trim().replace(/^@/, '').toLowerCase() !== username.toLowerCase()) return;
		picturePending = platform;
		pictureFeedback[platform] = { message: '', error: false };
		try {
			const body = new FormData();
			body.set('platform', platform);
			body.set('username', username);
			const response = await fetch('/members?/pullPicture', {
				method: 'POST', body,
				headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
				signal: AbortSignal.timeout(20_000)
			});
			const result = deserialize(await response.text());
			if (result.type === 'success') {
				await invalidateAll();
				pictureFeedback[platform] = { message: 'Picture updated.', error: false };
			} else {
				pictureFeedback[platform] = {
					message: result.type === 'failure' && typeof result.data?.message === 'string'
						? result.data.message : 'Unable to update the picture. Please try again.',
					error: true
				};
			}
		} catch {
			pictureFeedback[platform] = { message: 'Unable to update the picture. Please try again.', error: true };
		} finally {
			picturePending = null;
		}
	}

	const submit: SubmitFunction = ({ formData, cancel }) => {
		message = '';
		if (busy) { cancel(); return; }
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

<form method="POST" action="/members?/update" use:enhance={submit} aria-label="Edit member usernames" aria-busy={busy} class="p-2">
	<input type="hidden" name="id" value={member.id} />
	<fieldset disabled={pending} class="grid grid-cols-2 gap-3 disabled:opacity-60">
		{#each platforms as platform (platform)}
			{@const savedUsername = platform === 'twitch' ? member.twitchUsername : member.twitterUsername}
			{@const changed = drafts[platform].trim().replace(/^@/, '').toLowerCase() !== (savedUsername ?? '').toLowerCase()}
			{@const label = platform === 'twitch' ? 'Twitch' : 'Twitter'}
			<div class="min-w-0">
				<label for={`edit-${platform}-${member.id}`} class="mb-2 flex items-center gap-1.5 text-xs {platform === 'twitch' ? 'text-violet-300' : 'text-sky-300'}"><PlatformIcon {platform} /> {label}</label>
				{#if platform === 'twitch'}
					<input bind:this={firstInput} bind:value={drafts[platform]} id={`edit-${platform}-${member.id}`} name={`${platform}Username`} placeholder="@username" autocomplete="off" autocapitalize="none" spellcheck="false" pattern="@?[A-Za-z0-9_]+" title="Use a username, with an optional @ prefix." aria-describedby={`edit-error-${member.id}`} class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-2 text-xs focus-visible:outline-2 focus-visible:outline-violet-300" />
				{:else}
					<input bind:value={drafts[platform]} id={`edit-${platform}-${member.id}`} name={`${platform}Username`} placeholder="@username" autocomplete="off" autocapitalize="none" spellcheck="false" pattern="@?[A-Za-z0-9_]+" title="Use a username, with an optional @ prefix." aria-describedby={`edit-error-${member.id}`} class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-2 text-xs focus-visible:outline-2 focus-visible:outline-sky-300" />
				{/if}
				<button type="button" disabled={busy || !savedUsername || changed} onclick={() => updatePicture(platform)} aria-label={`Update ${label} profile picture`} aria-describedby={`picture-status-${platform}-${member.id}`} class="mt-2 w-full rounded-lg border border-zinc-700 px-2 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-lime-300 disabled:cursor-not-allowed disabled:opacity-40">
					{picturePending === platform ? 'Updating...' : 'Update picture'}
				</button>
				<p id={`picture-status-${platform}-${member.id}`} role="status" class="mt-1 text-[11px] {pictureFeedback[platform].error ? 'text-red-300' : 'text-zinc-400'}">
					{#if changed}Save this username first.{:else if !savedUsername}Save a username to add a picture.{:else}{pictureFeedback[platform].message}{/if}
				</p>
			</div>
		{/each}
	</fieldset>
	<p id={`edit-error-${member.id}`} role="alert" class="mt-2 text-xs text-red-300">{message}</p>
	<div class="mt-3 flex justify-end gap-2">
		<button type="button" disabled={busy} onclick={oncancel} class="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-lime-300 disabled:opacity-50">Cancel</button>
		<button type="submit" disabled={busy} class="rounded-lg bg-lime-300 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-lime-300 disabled:cursor-wait disabled:opacity-50">{pending ? 'Saving...' : 'Save'}</button>
	</div>
</form>
