<script lang="ts">
	import { onMount } from 'svelte';
	import { TIERS, cleanPlacements, readDraft, placementSignature, movePlacement, DRAFT_STORAGE_KEY, type Tier, type Placements } from '#lib/tierlist.ts';
	import TierMember from './TierMember.svelte';
	import type { CardMember } from './MemberCard.svelte';

	const tiers = TIERS;
	let { members, submission = null }: { members: CardMember[]; submission?: { placements: Placements; updatedAt: string } | null } = $props();
	let placements = $state<Placements>({});
	let selectedId = $state<string | null>(null);
	let draggingId = $state<string | null>(null);
	let dropTarget = $state<Tier | 'pool' | null>(null);
	let insertion = $state<{ memberId: string; side: 'before' | 'after'; beforeId: string | null } | null>(null);
	let announcement = $state('');
	let restored = $state(false);
	let storageAvailable = $state(true);
	let submitting = $state(false);
	let exporting = $state(false);
	let exportMessage = $state('');
	let exportFailed = $state(false);
	let submitMessage = $state('');
	let submitFailed = $state(false);
	let submittedSignature = $state(placementSignature({}));
	let submittedAt = $state<string | null>(null);
	const roster = $derived([...new Map(members.map((member) => [member.id, member])).values()]);
	const current = $derived(cleanPlacements(placements, roster.map((member) => member.id)));
	const dirty = $derived(placementSignature(current) !== submittedSignature);

	$effect(() => {
		if (!draggingId || submitting) return;
		let pointerY: number | null = null;
		let frame = 0;
		let previousTime = 0;

		function stopScrolling() {
			pointerY = null;
			cancelAnimationFrame(frame);
			frame = 0;
			previousTime = 0;
		}
		function scrollFrame(time: number) {
			frame = 0;
			if (pointerY === null) return;
			const edge = Math.min(100, window.innerHeight / 5);
			const speed = pointerY < edge ? -(1 - pointerY / edge)
				: pointerY > window.innerHeight - edge ? 1 - (window.innerHeight - pointerY) / edge : 0;
			if (!speed) { previousTime = 0; return; }
			const elapsed = previousTime ? Math.min(time - previousTime, 50) : 16;
			previousTime = time;
			const before = window.scrollY;
			// Increase speed near the edge; ignore CSS smooth scrolling during a drag.
			window.scrollBy({ top: speed * 900 * elapsed / 1000, behavior: 'instant' });
			if (window.scrollY !== before) frame = requestAnimationFrame(scrollFrame);
			else previousTime = 0;
		}
		function trackDrag(event: DragEvent) {
			if (event.clientY < 0 || event.clientY > window.innerHeight || event.clientX < 0 || event.clientX > window.innerWidth) {
				stopScrolling();
				return;
			}
			pointerY = event.clientY;
			if (!frame) frame = requestAnimationFrame(scrollFrame);
		}
		function leaveWindow(event: DragEvent) {
			if (event.relatedTarget === null && (
				event.target === document.documentElement || event.target === document ||
				event.clientX <= 0 || event.clientX >= window.innerWidth || event.clientY <= 0 || event.clientY >= window.innerHeight
			)) stopScrolling();
		}
		document.addEventListener('dragover', trackDrag, true);
		document.addEventListener('dragleave', leaveWindow);
		window.addEventListener('drop', endDrag);
		window.addEventListener('dragend', endDrag);
		window.addEventListener('blur', stopScrolling);
		return () => {
			stopScrolling();
			document.removeEventListener('dragover', trackDrag, true);
			document.removeEventListener('dragleave', leaveWindow);
			window.removeEventListener('drop', endDrag);
			window.removeEventListener('dragend', endDrag);
			window.removeEventListener('blur', stopScrolling);
		};
	});

	onMount(() => {
		const ids = roster.map((member) => member.id);
		const saved = cleanPlacements(submission?.placements ?? {}, ids);
		submittedSignature = placementSignature(saved);
		submittedAt = submission?.updatedAt ?? null;
		try { placements = readDraft(localStorage.getItem(DRAFT_STORAGE_KEY), ids) ?? saved; }
		catch { storageAvailable = false; placements = saved; }
		restored = true;
	});

	$effect(() => {
		if (!restored || submitting) return;
		try {
			if (placementSignature(current) !== submittedSignature) {
				localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ version: 1, placements: current }));
			} else localStorage.removeItem(DRAFT_STORAGE_KEY);
			storageAvailable = true;
		} catch { storageAvailable = false; }
	});

	async function downloadImage() {
		if (!restored || exporting || !rankedCount) return;
		exporting = true;
		exportMessage = '';
		exportFailed = false;
		const snapshot = { ...current };
		const members = roster.map(member => ({ ...member }));
		try {
			const { downloadTierlistImage } = await import('#lib/tierlist-image.ts');
			const { fallbackCount } = await downloadTierlistImage(members, snapshot);
			exportMessage = fallbackCount
				? `Image download started. ${fallbackCount} profile ${fallbackCount === 1 ? 'picture could' : 'pictures could'} not be exported; initials were used instead.`
				: 'Image download started.';
		} catch (error) {
			exportFailed = true;
			exportMessage = error instanceof Error ? error.message : 'Unable to download the image. Please try again.';
		} finally { exporting = false; }
	}

	async function submitTierlist() {
		if (!restored || submitting || !dirty || !Object.keys(current).length) return;
		let snapshot = current;
		try {
			localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ version: 1, placements: snapshot }));
			snapshot = readDraft(localStorage.getItem(DRAFT_STORAGE_KEY), roster.map((member) => member.id)) ?? snapshot;
			storageAvailable = true;
		} catch { storageAvailable = false; }
		selectedId = null;
		submitting = true;
		submitMessage = '';
		submitFailed = false;
		try {
			const response = await fetch('/api/submissions', {
				method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
				body: JSON.stringify({ placements: snapshot }), signal: AbortSignal.timeout(20_000)
			});
			const result = await response.json().catch(() => null);
			if (!response.ok || !result) throw new Error(typeof result?.message === 'string' ? result.message : 'Unable to submit your tierlist. Your draft has been kept. Please try again.');
			if (!result.submission || typeof result.submission.updatedAt !== 'string') throw new Error('Unable to confirm your submission. Your draft has been kept.');
			const replacing = submittedAt !== null;
			submittedSignature = placementSignature(snapshot);
			submittedAt = result.submission.updatedAt;
			placements = snapshot;
			try { localStorage.removeItem(DRAFT_STORAGE_KEY); } catch { storageAvailable = false; }
			submitMessage = replacing ? 'Your submission has been updated.' : 'Tierlist submitted. Thank you!';
		} catch (caught) {
			submitFailed = true;
			submitMessage = caught instanceof DOMException && (caught.name === 'TimeoutError' || caught.name === 'AbortError')
				? 'Submission timed out. Your draft has been kept. Please try again.'
				: caught instanceof TypeError ? 'Unable to connect. Your draft has been kept. Please try again.'
				: caught instanceof Error ? caught.message : 'Unable to submit. Your draft has been kept.';
		} finally { submitting = false; }
	}

	function resetList() {
		if (submitting) return;
		placements = {}; selectedId = null; draggingId = null; dropTarget = null; submitMessage = '';
		announcement = 'Tierlist reset. All members returned to the pool.';
	}
	// Partition once so the pool and every tier always agree on a member's location.
	const board = $derived.by(() => {
		const pool: CardMember[] = [];
		const ranked = new Map<Tier, CardMember[]>(tiers.map((tier) => [tier.label, []]));
		for (const member of roster) {
			const tier = placements[member.id];
			if (tier && ranked.has(tier)) ranked.get(tier)!.push(member);
			else pool.push(member);
		}
		const positions = new Map(Object.keys(placements).map((id, index) => [id, index]));
		for (const members of ranked.values()) members.sort((a, b) => positions.get(a.id)! - positions.get(b.id)!);
		return { pool, ranked };
	});
	const unranked = $derived(board.pool);
	const rankedCount = $derived(roster.length - unranked.length);
	const selected = $derived(roster.find((member) => member.id === selectedId));

	function selectMember(member: CardMember) {
		if (!restored || submitting) return;
		selectedId = selectedId === member.id ? null : member.id;
		announcement = selectedId ? `Selected ${member.twitchUsername ?? member.twitterUsername}. Choose a tier from the menu, or tap a tier letter.` : 'Selection cleared.';
	}

	function place(id: string | null, tier: Tier | 'pool', beforeId?: string | null) {
		if (!restored || submitting) return;
		const member = roster.find((member) => member.id === id);
		if (!member) return;
		if (beforeId !== undefined || placements[member.id] !== tier) placements = movePlacement(placements, member.id, tier, beforeId);
		submitMessage = '';
		selectedId = null;
		draggingId = null;
		dropTarget = null;
		insertion = null;
		announcement = `${member.twitchUsername ?? member.twitterUsername} moved to ${tier === 'pool' ? 'the member pool' : `${tier} tier`}.`;
	}

	function startDrag(event: DragEvent, member: CardMember) {
		if (!restored || submitting) { event.preventDefault(); return; }
		if (!event.dataTransfer) return;
		draggingId = member.id;
		selectedId = null;
		event.dataTransfer.setData('text/plain', member.id);
		event.dataTransfer.effectAllowed = 'move';
	}

	function dragOver(event: DragEvent, tier: Tier | 'pool') {
		if (!draggingId || submitting) return;
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
		dropTarget = tier;
		insertion = null;
	}

	function dragOverMember(event: DragEvent, tier: Tier, memberId: string) {
		if (!draggingId || submitting) return;
		event.stopPropagation();
		dragOver(event, tier);
		if (memberId === draggingId) { insertion = { memberId, side: 'before', beforeId: memberId }; return; }
		const rect = event.currentTarget instanceof HTMLElement ? event.currentTarget.getBoundingClientRect() : null;
		const side = rect && event.clientX >= rect.left + rect.width / 2 ? 'after' : 'before';
		const members = (board.ranked.get(tier) ?? []).filter(member => member.id !== draggingId);
		const index = members.findIndex(member => member.id === memberId);
		insertion = { memberId, side, beforeId: side === 'before' ? memberId : members[index + 1]?.id ?? null };
	}

	function reorder(id: string, direction: -1 | 1) {
		const tier = placements[id];
		if (!tier) return;
		const members = board.ranked.get(tier) ?? [];
		const index = members.findIndex(member => member.id === id);
		if (index < 0 || index + direction < 0 || index + direction >= members.length) return;
		place(id, tier, members[index + (direction < 0 ? -1 : 2)]?.id ?? null);
	}

	function drop(event: DragEvent, tier: Tier | 'pool') {
		event.preventDefault();
		// Only accept members dragged from this board, not arbitrary external data.
		if (draggingId) place(draggingId, tier, insertion?.beforeId ?? null);
	}

	function endDrag() { draggingId = null; dropTarget = null; insertion = null; }
</script>

<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
	<p class="text-sm text-muted">{rankedCount} of {roster.length} ranked</p>
	<div class="flex flex-wrap gap-2">
		<button type="button" data-download-tierlist disabled={!restored || exporting || rankedCount === 0} onclick={downloadImage} class="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-secondary hover:border-border-hover focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-40">{exporting ? 'Creating image…' : 'Download image'}</button>
		<button type="button" disabled={!restored || submitting || rankedCount === 0} onclick={resetList} class="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-secondary hover:border-border-hover focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-40">Reset tierlist</button>
	</div>
</div>
<p role="status" class="mb-3 text-sm {exportFailed ? 'text-danger-text' : 'text-muted'}">{exportMessage}</p>

<p class="mb-2 text-sm text-muted">Drag members into a tier or between other members to set their order.</p>
<p class="mb-4 text-sm text-secondary">You can also click or tap a member to choose their tier.</p>
<p role="status" class="mb-4 min-h-5 text-sm text-accent">{announcement}</p>

<section aria-label="Community tierlist" class="overflow-hidden rounded-xl border border-border">
	{#each tiers as tier (tier.label)}
		{@const ranked = board.ranked.get(tier.label) ?? []}
		<section
			aria-label={`${tier.label} tier`}
			ondragover={(event) => dragOver(event, tier.label)}
			ondrop={(event) => drop(event, tier.label)}
			ondragleave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) dropTarget = null; }}
			class="flex min-h-24 border-b border-border last:border-b-0 {dropTarget === tier.label ? 'bg-accent/15' : 'bg-surface/60'}"
		>
			<button type="button" disabled={!selected || submitting || !restored} onclick={() => place(selectedId, tier.label)} aria-label={selected ? `Place ${selected.twitchUsername ?? selected.twitterUsername} in ${tier.label} tier` : `${tier.label} tier. Select a member to place them here.`} class="{tier.color} w-14 shrink-0 text-2xl font-black text-on-tier focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-on-tier sm:w-20">
				{tier.label}
			</button>
			<div class="flex min-w-0 flex-1 flex-wrap items-center gap-2 p-3">
				{#each ranked as member, index (member.id)}
					<div role="group" aria-label={`Placement of ${member.twitchUsername ?? member.twitterUsername}`} class="relative min-w-0 max-w-full" data-tier-member={member.id} ondragover={(event) => dragOverMember(event, tier.label, member.id)} ondrop={(event) => { event.stopPropagation(); drop(event, tier.label); }}>
						{#if draggingId && draggingId !== member.id && dropTarget === tier.label && insertion?.memberId === member.id}
							<span aria-hidden="true" class="pointer-events-none absolute top-0 bottom-0 w-0.5 rounded-full bg-accent {insertion.side === 'before' ? '-left-1.5' : '-right-1.5'}"></span>
						{/if}
						<TierMember {member} currentTier={placements[member.id]} onplace={(tier) => place(member.id, tier)} onreorder={(direction) => reorder(member.id, direction)} canMoveEarlier={index > 0} canMoveLater={index < ranked.length - 1} disabled={!restored || submitting} selected={selectedId === member.id} dragging={draggingId === member.id} onselect={() => selectMember(member)} ondragstart={(event) => startDrag(event, member)} ondragend={endDrag} />
					</div>
				{:else}
					<p class="text-xs text-subtle">{selected ? `Tap ${tier.label} to place your selected member` : 'Drag members here'}</p>
				{/each}
			</div>
		</section>
	{/each}
</section>

<section
	aria-labelledby="member-pool-title"
	ondragover={(event) => dragOver(event, 'pool')}
	ondrop={(event) => drop(event, 'pool')}
	ondragleave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) dropTarget = null; }}
	class="mt-8 rounded-2xl border border-dashed p-4 sm:p-5 {dropTarget === 'pool' ? 'border-accent bg-accent/10' : 'border-border bg-surface/40'}"
>
	<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
		<h2 id="member-pool-title" class="text-lg font-bold">Members <span class="ml-2 text-sm font-normal text-muted">{unranked.length} unranked</span></h2>
		{#if selected && placements[selected.id]}
			<button type="button" disabled={submitting || !restored} onclick={() => place(selectedId, 'pool')} class="rounded-lg border border-border-strong px-3 py-2 text-xs font-semibold text-secondary hover:text-accent focus-visible:outline-2 focus-visible:outline-focus">Return selected member here</button>
		{/if}
	</div>
	<div class="flex flex-wrap gap-3">
		{#each unranked as member (member.id)}
			<TierMember {member} currentTier={placements[member.id]} onplace={(tier) => place(member.id, tier)} disabled={!restored || submitting} selected={selectedId === member.id} dragging={draggingId === member.id} onselect={() => selectMember(member)} ondragstart={(event) => startDrag(event, member)} ondragend={endDrag} />
		{:else}
			<p class="py-4 text-sm text-muted">{roster.length ? 'Everyone is ranked. Drag a member back here to unrank them.' : 'No members have been added yet.'}</p>
		{/each}
	</div>
</section>
<div class="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface/50 p-4">
	<div class="text-sm">
		<p class="text-secondary">{dirty ? 'You have an unsubmitted draft.' : submittedAt ? 'Your latest tierlist is submitted.' : 'Rank members, then submit your tierlist.'}</p>
		<p class="mt-1 text-xs text-subtle">Unranked members are excluded. Submitting again replaces this browser's previous ranking.</p>
	</div>
	<button type="button" data-submit-tierlist onclick={submitTierlist} disabled={!restored || submitting || rankedCount === 0 || !dirty} class="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-40">{submitting ? 'Submitting...' : submittedAt ? 'Update submission' : 'Submit tierlist'}</button>
</div>
<p role="status" class="mt-3 text-sm {submitFailed ? 'text-danger-text' : 'text-accent'}">{submitMessage}</p>
<p class="mt-3 text-xs text-subtle">{storageAvailable ? 'Unsubmitted changes are saved automatically in this browser.' : 'Browser storage is unavailable. You can still submit, but unsaved changes will be lost when you leave.'}</p>


