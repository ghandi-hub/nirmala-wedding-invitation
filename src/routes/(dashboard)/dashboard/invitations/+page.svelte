<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageProps } from './$types';
	import Badge from '$lib/components/ui/Badge.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';

	let { data, form }: PageProps = $props();
	$effect(() => { if (form?.createdId) void goto(`/dashboard/invitations/${form.createdId}`); });

	let query = $state('');
	let status = $state<'all' | 'published' | 'draft'>('all');

	const filtered = $derived(
		data.invitations.filter((invite) => {
			const matchStatus = status === 'all' || invite.status === status;
			const q = query.trim().toLowerCase();
			const matchQuery = !q || invite.title.toLowerCase().includes(q) || invite.slug.toLowerCase().includes(q);
			return matchStatus && matchQuery;
		})
	);

	const updatedLabel = (value: unknown) =>
		value instanceof Date ? value.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
</script>

<div class="space-y-6 min-w-0">
	<header class="flex flex-wrap items-end justify-between gap-4">
		<div class="space-y-1 min-w-0">
			<p class="section-eyebrow text-primary">Konten</p>
			<h1 class="text-3xl font-bold font-display italic">Undangan</h1>
			<p class="text-base-content/70">Semua undangan yang sedang kalian siapkan ada di sini.</p>
		</div>
		<!-- CTA disabled: create endpoint not yet available -->
		<form method="POST" action="?/create"><button type="submit" class="btn btn-primary">Buat undangan</button></form>
	</header>

	<div class="card bg-base-100 border border-base-300 shadow-sm" role="search">
		<div class="card-body p-4 sm:p-5">
			<div class="flex flex-col sm:flex-row gap-3">
				<label class="input input-bordered flex items-center gap-2 w-full sm:flex-1 min-w-0">
					<span class="sr-only">Cari undangan</span>
					<input type="search" placeholder="Cari judul atau slug…" bind:value={query} class="grow" />
					{#if query}
						<button type="button" class="btn btn-ghost btn-sm btn-circle btn-xs" onclick={() => (query = '')} aria-label="Hapus pencarian">
							×
						</button>
					{/if}
				</label>

				<div class="flex gap-2" role="group" aria-label="Filter status">
					<button type="button" class="btn btn-sm {status === 'all' ? 'btn-primary' : 'btn-outline'}" onclick={() => (status = 'all')} aria-pressed={status === 'all'}>
						Semua
					</button>
					<button type="button" class="btn btn-sm {status === 'published' ? 'btn-primary' : 'btn-outline'}" onclick={() => (status = 'published')} aria-pressed={status === 'published'}>
						Terbit
					</button>
					<button type="button" class="btn btn-sm {status === 'draft' ? 'btn-primary' : 'btn-outline'}" onclick={() => (status = 'draft')} aria-pressed={status === 'draft'}>
						Draft
					</button>
				</div>
			</div>
		</div>
	</div>

	{#if data.invitations.length === 0}
		<EmptyState
			title="Belum ada undangan"
				description="Mulai dari satu tema. Undangan yang kalian buat akan muncul di sini."
		/>
	{:else if filtered.length === 0}
		<EmptyState title="Tidak ada undangan yang cocok" description="Coba ubah kata kunci atau filter status." />
	{:else}
		<!-- Desktop Table -->
		<section class="hidden md:block card bg-base-100 border border-base-300 shadow-sm" aria-label="Daftar undangan">
			<div class="overflow-x-auto">
				<table class="table table-zebra">
					<thead>
						<tr>
							<th>Judul</th>
							<th>Status</th>
							<th>Revisi</th>
							<th class="w-28"></th>
						</tr>
					</thead>
					<tbody>
						{#each filtered as invite (invite.id)}
							<tr>
								<td>
									<strong class="block truncate">{invite.title}</strong>
									<small class="text-base-content/60">/{invite.slug}</small>
								</td>
								<td>
									<Badge tone={invite.status === 'published' ? 'success' : 'neutral'}>
										{invite.status === 'published' ? 'Terbit' : 'Draft'}
									</Badge>
								</td>
								<td class="text-base-content/70">Revisi {invite.revision}</td>
								<td class="text-right">
									<a
										href={'/dashboard/invitations/' + invite.id}
										class="btn btn-ghost btn-sm"
										aria-label="Kelola {invite.title}"
									>
										Kelola
									</a>
									<form method="POST" action="?/delete" class="inline" onsubmit={(event) => { if (!confirm('Hapus undangan ini? Undangan akan dipindahkan ke arsip.')) event.preventDefault(); }}>
										<input type="hidden" name="invitationId" value={invite.id} />
										<button type="submit" class="btn btn-ghost btn-sm text-error" aria-label="Hapus {invite.title}">Hapus</button>
									</form>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<!-- Mobile List -->
		<section class="md:hidden space-y-4" aria-label="Daftar undangan">
			{#each filtered as invite (invite.id)}
				<div class="card bg-base-100 border border-base-300 hover:border-primary transition-colors text-base-content">
					<div class="card-body p-4 gap-2">
						<div class="flex items-start justify-between gap-3 min-w-0">
							<div class="min-w-0 flex-1">
								<strong class="block truncate text-base">{invite.title}</strong>
								<small class="text-base-content/60">/{invite.slug} · Revisi {invite.revision}</small>
							</div>
							<Badge tone={invite.status === 'published' ? 'success' : 'neutral'} class="shrink-0">
								{invite.status === 'published' ? 'Terbit' : 'Draft'}
							</Badge>
						</div>
						<div class="text-sm text-base-content/60">
							Diperbarui {updatedLabel(invite.updatedAt)}
						</div>
						<div class="flex gap-2">
							<a href={'/dashboard/invitations/' + invite.id} class="btn btn-ghost btn-sm">Kelola</a>
							<form method="POST" action="?/delete" onsubmit={(event) => { if (!confirm('Hapus undangan ini? Undangan akan dipindahkan ke arsip.')) event.preventDefault(); }}>
								<input type="hidden" name="invitationId" value={invite.id} />
								<button type="submit" class="btn btn-ghost btn-sm text-error">Hapus</button>
							</form>
						</div>
					</div>
				</div>
			{/each}
		</section>
	{/if}
	{#if form?.message}<div role="status" class="alert alert-success">{form.message}</div>{/if}
</div>
