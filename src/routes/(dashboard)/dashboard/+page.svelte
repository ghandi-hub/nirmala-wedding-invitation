<script lang="ts">
	import type { PageProps } from './$types';
	import Button from '$lib/components/ui/Button.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';

	let { data }: PageProps = $props();

	const publishedCount = $derived(data.invitations.filter((i) => i.status === 'published').length);
	const draftCount = $derived(data.invitations.filter((i) => i.status === 'draft').length);
	const recent = $derived(data.invitations.slice(0, 5));
	const updatedLabel = (value: unknown) =>
		value instanceof Date ? value.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
</script>

<div class="space-y-8 min-w-0">
	<header class="flex flex-wrap items-end justify-between gap-4">
		<div class="space-y-1 min-w-0">
			<p class="section-eyebrow text-primary">Ringkasan workspace</p>
			<h1 class="text-3xl font-bold font-display italic">Selamat datang kembali.</h1>
			<p class="text-base-content/70">Lihat perkembangan undangan dan kabar dari tamu di sini.</p>
		</div>
		<Button href="/dashboard/invitations" variant="primary">Buat undangan</Button>
	</header>

	<section aria-label="Ringkasan undangan" class="grid gap-4 sm:grid-cols-3">
		<div class="stat bg-base-100 border border-base-300 rounded-box shadow-sm">
			<div class="stat-title">Total undangan</div>
			<div class="stat-value text-primary">{data.invitations.length}</div>
			<div class="stat-desc">Semua undangan workspace</div>
		</div>
		<div class="stat bg-base-100 border border-base-300 rounded-box shadow-sm">
			<div class="stat-title">Sudah diterbitkan</div>
			<div class="stat-value text-success">{publishedCount}</div>
			<div class="stat-desc">Tayang untuk publik</div>
		</div>
		<div class="stat bg-base-100 border border-base-300 rounded-box shadow-sm">
			<div class="stat-title">Draft</div>
			<div class="stat-value text-warning">{draftCount}</div>
			<div class="stat-desc">Belum diterbitkan</div>
		</div>
	</section>

	<section class="card bg-base-100 border border-base-300 shadow-sm" aria-labelledby="recent-heading">
		<div class="card-body p-6 gap-4">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<h2 id="recent-heading" class="card-title text-lg">Yang baru kamu kerjakan</h2>
				{#if data.invitations.length > 0}
					<a href="/dashboard/invitations" class="link link-primary text-sm">Lihat semua undangan</a>
				{/if}
			</div>

			{#if data.invitations.length}
				<ul class="divide-y divide-base-300">
					{#each recent as invite (invite.id)}
						<li>
							<a
								href={'/dashboard/invitations/' + invite.id}
								class="flex items-center justify-between gap-4 py-3 hover:bg-base-200 rounded-box px-2 -mx-2 transition-colors text-base-content"
							>
								<span class="min-w-0">
									<strong class="block truncate">{invite.title}</strong>
									<small class="text-base-content/60">/{invite.slug}{invite.updatedAt ? ' · ' + updatedLabel(invite.updatedAt) : ''}</small>
								</span>
								<Badge tone={invite.status === 'published' ? 'success' : 'neutral'}>
									{invite.status === 'published' ? 'Terbit' : 'Draft'}
								</Badge>
							</a>
						</li>
					{/each}
				</ul>
			{:else}
				<EmptyState
					title="Belum ada undangan"
					description="Buat undangan pertama Anda untuk mulai membagikan tautan personal ke tamu."
				>
					{#snippet action()}
						<Button href="/dashboard/invitations" variant="primary">Buat undangan</Button>
					{/snippet}
				</EmptyState>
			{/if}
		</div>
	</section>
</div>
