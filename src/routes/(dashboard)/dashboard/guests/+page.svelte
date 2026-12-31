<script lang="ts">
	import type { PageProps } from './$types';
	import Badge from '$lib/components/ui/Badge.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Alert from '$lib/components/ui/Alert.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import ContactPicker from '$lib/components/ui/ContactPicker.svelte';
	import { MessageCircle, Link2Off, RefreshCw } from '@lucide/svelte';
	import { invitationMessage, normalizePhone, whatsappLink } from '$lib/domain/whatsapp';

	let { data, form }: PageProps = $props();

	let linkInput = $state<HTMLInputElement>();
	let copied = $state(false);
	let createOpen = $state(false);
	let revokeTarget = $state<{ id: string; name: string } | null>(null);
	let regenerateTarget = $state<{ id: string; name: string } | null>(null);
	let linkDialogOpen = $state(false);
	let createName = $state('');
	let createPhone = $state('');
	let shareTarget = $state<{ id: string; name: string } | null>(null);
	let sharePhone = $state('');
	let messagePhone = $state('');

	const hasLink = $derived(Boolean(form?.personalLink));
	$effect(() => {
		if (hasLink) {
			linkDialogOpen = true;
			messagePhone = form?.share?.phone ?? '';
		}
	});
	const message = $derived(invitationMessage(form?.share?.name ?? '', form?.share?.coupleName ?? '', form?.personalLink ?? ''));
	const whatsappUrl = $derived(whatsappLink(messagePhone, message));

	async function copyLink() {
		const value = form?.personalLink;
		if (!value) return;
		copied = false;
		try {
			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(value);
				copied = true;
				return;
			}
		} catch {
			// Clipboard API can be blocked; fall back to manual selection.
		}
		linkInput?.focus();
		linkInput?.select();
	}
</script>

{#snippet guestActions(guest: (typeof data.guests)[number])}
	<div class="flex items-center gap-2">
		{#if !guest.revokedAt}
			<span class="tooltip tooltip-top" data-tip="Kirim via WhatsApp">
			<button type="button" class="btn btn-sm btn-square btn-outline text-success"
				aria-label={'Kirim via WhatsApp untuk ' + guest.displayName}
				onclick={() => { shareTarget = { id: guest.id, name: guest.displayName }; sharePhone = guest.phone ?? ''; }}>
				<MessageCircle size={18} aria-hidden="true" />
			</button>
			</span>
			<span class="tooltip tooltip-top" data-tip="Cabut tautan personal">
			<button type="button" class="btn btn-sm btn-square btn-ghost text-error"
				aria-label={'Cabut tautan personal ' + guest.displayName}
				onclick={() => (revokeTarget = { id: guest.id, name: guest.displayName })}>
				<Link2Off size={18} aria-hidden="true" />
			</button>
			</span>
		{/if}
		<span class="tooltip tooltip-top" data-tip="Buat tautan personal baru">
		<button type="button" class="btn btn-sm btn-square btn-ghost"
			aria-label={'Buat tautan personal baru untuk ' + guest.displayName}
			onclick={() => (regenerateTarget = { id: guest.id, name: guest.displayName })}>
			<RefreshCw size={18} aria-hidden="true" />
		</button>
		</span>
	</div>
{/snippet}

<div class="space-y-6 min-w-0">
	<header class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
		<div class="space-y-1 min-w-0">
			<p class="section-eyebrow text-primary">Tamu</p>
			<h1 class="text-3xl font-bold font-display italic">Daftar tamu</h1>
			<p class="text-base-content/70">Buat tautan personal, pantau RSVP, dan moderasi ucapan.</p>
		</div>
		<div class="flex flex-wrap items-center gap-3">
			<form method="GET" class="flex items-center gap-2 min-w-0">
				<label class="sr-only" for="invitation-selector">Pilih undangan</label>
				<select
					id="invitation-selector"
					name="invitation"
					class="select select-bordered select-sm max-w-52"
					onchange={(event) => event.currentTarget.form?.requestSubmit()}
				>
					{#each data.invitations as invitation (invitation.id)}
						<option value={invitation.id} selected={invitation.id === data.selectedId}>{invitation.title}</option>
					{/each}
				</select>
			</form>
			<Button variant="primary" onclick={() => (createOpen = true)}>Tambah tamu</Button>
		</div>
	</header>

	{#if form?.message && !form.personalLink}
		<Alert tone={form.message.includes('tidak') || form.message.includes('diperlukan') ? 'warning' : 'success'}>
			<p>{form.message}</p>
		</Alert>
	{/if}

	<section aria-label="Ringkasan RSVP" class="grid gap-4 grid-cols-2 lg:grid-cols-5">
		<div class="stat bg-base-100 border border-base-300 rounded-box shadow-sm p-4">
			<div class="stat-title text-xs">Total tamu</div>
			<div class="stat-value text-2xl" data-testid="total-guests">{data.summary.totalGuests}</div>
		</div>
		<div class="stat bg-base-100 border border-base-300 rounded-box shadow-sm p-4">
			<div class="stat-title text-xs">Hadir</div>
			<div class="stat-value text-2xl text-success" data-testid="attending-guests">{data.summary.attendingGuests}</div>
		</div>
		<div class="stat bg-base-100 border border-base-300 rounded-box shadow-sm p-4">
			<div class="stat-title text-xs">Jumlah hadir</div>
			<div class="stat-value text-2xl" data-testid="attending-count">{data.summary.attendingCount}</div>
		</div>
		<div class="stat bg-base-100 border border-base-300 rounded-box shadow-sm p-4">
			<div class="stat-title text-xs">Tidak hadir</div>
			<div class="stat-value text-2xl" data-testid="not-attending-guests">{data.summary.notAttendingGuests}</div>
		</div>
		<div class="stat bg-base-100 border border-base-300 rounded-box shadow-sm p-4">
			<div class="stat-title text-xs">Belum menjawab</div>
			<div class="stat-value text-2xl text-warning" data-testid="unanswered-guests">{data.summary.unansweredGuests}</div>
		</div>
	</section>

	<section class="card bg-base-100 border border-base-300 shadow-sm" aria-labelledby="guest-table-heading">
		<div class="card-body p-5 sm:p-6 gap-4">
			<h2 id="guest-table-heading" class="card-title text-lg">Tamu undangan</h2>

			{#if data.guests.length}
				<!-- Desktop table -->
				<div class="hidden md:block overflow-x-auto">
					<table class="table table-zebra">
						<thead>
							<tr><th>Nama</th><th>Maksimal</th><th>Status</th><th class="text-right">Aksi</th></tr>
						</thead>
						<tbody>
							{#each data.guests as guest (guest.id)}
								<tr>
									<td class="font-medium">{guest.displayName}
										{#if guest.phone}<div class="text-xs font-normal text-base-content/65">{guest.phone}</div>{/if}
									</td>
									<td>{guest.maxAttendees}</td>
									<td>
										{#if guest.revokedAt}
											<Badge tone="danger">Dicabut</Badge>
										{:else if guest.attending !== null}
											<Badge tone={guest.attending ? 'success' : 'neutral'}>
												{guest.attending ? 'Hadir' : 'Tidak hadir'} ({guest.attendeeCount})
											</Badge>
										{:else}
											<Badge tone="neutral">Menunggu RSVP</Badge>
										{/if}
									</td>
									<td>
										<div class="flex justify-end">{@render guestActions(guest)}</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>

				<!-- Mobile list -->
				<ul class="md:hidden space-y-3">
					{#each data.guests as guest (guest.id)}
						<li class="card bg-base-200 border border-base-300">
							<div class="card-body p-4 gap-3">
								<div class="flex items-start justify-between gap-3">
									<strong class="min-w-0 break-words">{guest.displayName}</strong>
									{#if guest.revokedAt}
										<Badge tone="danger">Dicabut</Badge>
									{:else if guest.attending !== null}
										<Badge tone={guest.attending ? 'success' : 'neutral'}>
											{guest.attending ? 'Hadir' : 'Tidak hadir'} ({guest.attendeeCount})
										</Badge>
									{:else}
										<Badge tone="neutral">Menunggu RSVP</Badge>
									{/if}
								</div>
								<p class="text-sm text-base-content/60">Maksimal {guest.maxAttendees} orang</p>
								{#if guest.phone}<p class="text-sm text-base-content/60">{guest.phone}</p>{/if}
								{@render guestActions(guest)}
							</div>
						</li>
					{/each}
				</ul>
			{:else}
				<EmptyState
					title="Belum ada tamu"
					description="Tambahkan tamu untuk membuat tautan personal dan melihat kabar kehadiran mereka."
				>
					{#snippet action()}
						<Button variant="primary" onclick={() => (createOpen = true)}>Tambah tamu</Button>
					{/snippet}
				</EmptyState>
			{/if}
		</div>
	</section>

	<section class="card bg-base-100 border border-base-300 shadow-sm" aria-labelledby="wishes-heading">
		<div class="card-body p-5 sm:p-6 gap-4">
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
				<h2 id="wishes-heading" class="card-title text-lg">Ucapan</h2>
				<form method="GET" class="flex items-end gap-2">
					<input type="hidden" name="invitation" value={data.selectedId} />
					<div class="form-control">
						<label class="label pb-1" for="wish-status"><span class="label-text text-xs">Status</span></label>
						<select id="wish-status" class="select select-bordered select-sm" name="wishStatus">
							<option value="" selected={data.wishStatus === ''}>Semua</option>
							<option value="pending" selected={data.wishStatus === 'pending'}>Menunggu</option>
							<option value="approved" selected={data.wishStatus === 'approved'}>Disetujui</option>
							<option value="rejected" selected={data.wishStatus === 'rejected'}>Ditolak</option>
						</select>
					</div>
					<Button type="submit" variant="outline" size="sm">Tampilkan</Button>
				</form>
			</div>

			{#each data.wishes as wish (wish.id)}
				<article class="border-t border-base-300 pt-4 first:border-t-0 first:pt-0" data-wish-id={wish.id}>
					<p class="flex items-center gap-2 mb-2">
						<strong>{wish.displayName}</strong>
						<Badge tone={wish.status === 'approved' ? 'success' : wish.status === 'rejected' ? 'danger' : 'warning'}>
							{wish.status === 'pending' ? 'Menunggu' : wish.status === 'approved' ? 'Disetujui' : 'Ditolak'}
						</Badge>
					</p>
					<p class="text-sm mb-3 break-words">{wish.body}</p>
					<div class="flex gap-2 flex-wrap">
						<form method="POST" action="?/moderate">
							<input type="hidden" name="wishId" value={wish.id} />
							<Button type="submit" variant="outline" size="sm" name="decision" value="approved">Setujui</Button>
						</form>
						<form method="POST" action="?/moderate">
							<input type="hidden" name="wishId" value={wish.id} />
							<Button type="submit" variant="ghost" size="sm" name="decision" value="rejected">Tolak</Button>
						</form>
					</div>
				</article>
			{:else}
				<p class="text-sm text-base-content/60">Tidak ada ucapan.</p>
			{/each}
		</div>
	</section>
</div>

<!-- Create guest modal -->
<Dialog open={createOpen} title="Tambah tamu" onclose={() => (createOpen = false)}>
	<form method="POST" action="?/create" class="space-y-4">
		<div class="form-control w-full">
			<label class="label" for="create-invitation"><span class="label-text">Undangan</span></label>
			<select id="create-invitation" class="select select-bordered w-full" name="invitationId" required>
				{#each data.invitations as invitation (invitation.id)}
					<option value={invitation.id} selected={invitation.id === data.selectedId}>{invitation.title}</option>
				{/each}
			</select>
		</div>
		<div class="form-control w-full">
			<label class="label" for="guest-name"><span class="label-text">Nama tamu</span></label>
			<input id="guest-name" class="input input-bordered w-full" name="displayName" bind:value={createName} minlength="1" maxlength="160" required />
		</div>
		<div class="form-control w-full gap-2">
			<label class="label" for="create-phone"><span class="label-text">Nomor WhatsApp (opsional)</span></label>
			<input id="create-phone" class="input input-bordered w-full" name="phone" type="tel" inputmode="tel"
				bind:value={createPhone} placeholder="08… atau +62…" aria-invalid={normalizePhone(createPhone) === null} />
			<ContactPicker onpick={(name, phone) => { if (name) createName = name.slice(0, 160); createPhone = phone; }} />
		</div>
		<div class="form-control w-full">
			<label class="label" for="guest-max"><span class="label-text">Maksimal hadir</span></label>
			<input id="guest-max" class="input input-bordered w-full" type="number" name="maxAttendees" min="1" max="20" value="1" required />
		</div>
		<div class="modal-action">
			<Button variant="ghost" onclick={() => (createOpen = false)}>Batal</Button>
			<Button type="submit" variant="primary">Tambah tamu</Button>
		</div>
	</form>
</Dialog>

<!-- Existing guest links contain a secret token stored only as a hash. -->
<Dialog open={Boolean(shareTarget)} title="Siapkan WhatsApp" onclose={() => (shareTarget = null)}>
	<form method="POST" action="?/share" class="space-y-4">
		<input type="hidden" name="guestId" value={shareTarget?.id ?? ''} />
		<p>Kirim undangan untuk <strong>{shareTarget?.name}</strong> melalui WhatsApp.</p>
		<label class="form-control gap-2" for="share-phone">
			<span class="label-text">Nomor WhatsApp (opsional)</span>
			<input id="share-phone" name="phone" type="tel" inputmode="tel" class="input input-bordered w-full"
				bind:value={sharePhone} placeholder="08… atau +62…" aria-invalid={normalizePhone(sharePhone) === null} />
		</label>
		<ContactPicker onpick={(_, phone) => (sharePhone = phone)} />
		<div class="alert alert-warning text-sm">
			Tautan personal baru akan dibuat. Tautan lama untuk tamu ini akan berhenti berlaku.
		</div>
		{#if data.localOrigin}<p class="text-sm text-warning">Tautan masih menggunakan localhost. Tamu memerlukan alamat aplikasi yang dapat diakses dari perangkat mereka.</p>{/if}
		<label class="label justify-start gap-3 cursor-pointer">
			<input type="checkbox" name="confirmRegenerate" value="yes" class="checkbox checkbox-sm" required />
			<span class="label-text">Saya memahami tautan lama akan dinonaktifkan</span>
		</label>
		<div class="modal-action">
			<Button variant="ghost" onclick={() => (shareTarget = null)}>Batal</Button>
			<Button type="submit" variant="primary"><MessageCircle size={16} /> Buka WhatsApp</Button>
		</div>
	</form>
</Dialog>

<!-- Revoke confirmation modal -->
<Dialog open={Boolean(revokeTarget)} title="Cabut tautan tamu?" onclose={() => (revokeTarget = null)}>
	<p class="text-sm text-base-content/70">
		Tautan personal untuk <strong>{revokeTarget?.name ?? ''}</strong> tidak lagi dapat membuka RSVP.
	</p>
	<form method="POST" action="?/revoke" class="flex justify-end gap-2 pt-2">
		<input type="hidden" name="guestId" value={revokeTarget?.id ?? ''} />
		<Button variant="ghost" onclick={() => (revokeTarget = null)}>Batal</Button>
		<Button type="submit" variant="danger">Ya, cabut</Button>
	</form>
</Dialog>

<!-- Regenerate confirmation modal -->
<Dialog open={Boolean(regenerateTarget)} title="Buat tautan baru?" onclose={() => (regenerateTarget = null)}>
	<form method="POST" action="?/regenerate" class="space-y-4">
		<input type="hidden" name="guestId" value={regenerateTarget?.id ?? ''} />
		<p class="text-sm text-base-content/70">
			Tautan lama untuk <strong>{regenerateTarget?.name ?? ''}</strong> akan berhenti berfungsi.
		</p>
		<label class="label cursor-pointer gap-2 justify-start" for="confirm-regenerate">
			<input id="confirm-regenerate" type="checkbox" name="confirmRegenerate" value="yes" required class="checkbox checkbox-primary checkbox-sm" />
			<span class="label-text">Tautan lama tidak berlaku</span>
		</label>
		<div class="flex justify-end gap-2">
			<Button variant="ghost" onclick={() => (regenerateTarget = null)}>Batal</Button>
			<Button type="submit" variant="primary">Buat tautan baru</Button>
		</div>
	</form>
</Dialog>

<!-- Personal link modal (shown once) -->
<Dialog open={linkDialogOpen} title="Tautan personal tamu" onclose={() => (linkDialogOpen = false)}>
	<Alert tone="success">{form?.message}</Alert>
	{#if data.localOrigin}<p class="text-sm text-warning">Tautan masih menggunakan localhost. Gunakan alamat publik sebelum membagikannya kepada tamu.</p>{/if}
	<div class="form-control w-full">
		<label class="label" for="personal-link"><span class="label-text">Tautan personal</span></label>
		<input class="input input-bordered w-full" id="personal-link" bind:this={linkInput} readonly value={form?.personalLink ?? ''} />
	</div>
	<p class="text-xs text-base-content/60" aria-live="polite">
		{copied ? 'Tautan tersalin ke papan klip.' : 'Jika tombol salin tidak bekerja, pilih teks lalu salin manual.'}
	</p>
	<div class="form-control gap-2">
		<label class="label-text" for="message-phone">Nomor WhatsApp (opsional)</label>
		<input id="message-phone" type="tel" class="input input-bordered w-full" bind:value={messagePhone} placeholder="08… atau +62…" />
		<p class="text-xs text-base-content/65">Kosongkan untuk memilih penerima di WhatsApp.</p>
	</div>
	<details class="text-sm">
		<summary class="cursor-pointer">Lihat pesan undangan</summary>
		<p class="whitespace-pre-wrap mt-3 break-words">{message}</p>
	</details>
	<div class="modal-action">
		<Button variant="outline" onclick={copyLink}>{copied ? 'Tersalin' : 'Salin tautan'}</Button>
		{#if whatsappUrl && form?.personalLink}
			<!-- External WhatsApp compose link, sent only by the user. -->
			<a class="btn btn-primary" href={whatsappUrl} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> Buka WhatsApp</a>
		{/if}
		<Button variant="primary" onclick={() => (linkDialogOpen = false)}>Selesai</Button>
	</div>
</Dialog>
