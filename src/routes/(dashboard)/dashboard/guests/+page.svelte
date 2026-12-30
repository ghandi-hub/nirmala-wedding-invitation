<script lang="ts">
	import type { PageProps } from './$types';
	import Badge from '$lib/components/ui/Badge.svelte';

	let { data, form }: PageProps = $props();

	let linkInput = $state<HTMLInputElement>();
	let copied = $state(false);
	let confirmRevoke = $state<string | null>(null);
	let confirmRegenerate = $state<string | null>(null);

	async function copyLink(event: MouseEvent) {
		const button = event.currentTarget as HTMLButtonElement;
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
			// Clipboard API can be blocked; fall through to manual selection.
		}
		linkInput?.focus();
		linkInput?.select();
		button.setAttribute('aria-label', 'Tautan dipilih. Tekan Ctrl+C untuk menyalin.');
	}

	function statusText(guest: { revokedAt: string | null; attending: boolean | null }) {
		if (guest.revokedAt) return 'Dicabut';
		if (guest.attending === null) return 'Menunggu RSVP';
		return guest.attending ? 'Hadir' : 'Tidak hadir';
	}
</script>

<div class="guests-page">
	<header class="page-header">
		<div>
			<p class="eyebrow">Tamu</p>
			<h1>Daftar tamu</h1>
			<p class="lead">Buat tautan personal, pantau RSVP, dan moderasi ucapan.</p>
		</div>
	</header>

	<section class="summary card" aria-label="Ringkasan RSVP">
		<h2>Ringkasan RSVP</h2>
		<dl class="summary-grid">
			<div><dt>Total tamu</dt><dd data-testid="total-guests">{data.summary.totalGuests}</dd></div>
			<div><dt>Hadir</dt><dd data-testid="attending-guests">{data.summary.attendingGuests}</dd></div>
			<div><dt>Jumlah hadir</dt><dd data-testid="attending-count">{data.summary.attendingCount}</dd></div>
			<div><dt>Tidak hadir</dt><dd data-testid="not-attending-guests">{data.summary.notAttendingGuests}</dd></div>
			<div><dt>Belum menjawab</dt><dd data-testid="unanswered-guests">{data.summary.unansweredGuests}</dd></div>
		</dl>
	</section>

	{#if form?.message}
		<section class="notice card" role="status" aria-live="polite">
			<p class="notice-text">{form.message}</p>
			{#if form.personalLink}
				<label class="link-label" for="personal-link">Tautan personal tamu</label>
				<div class="copy-row">
					<input class="input" id="personal-link" bind:this={linkInput} readonly value={form.personalLink} />
					<button class="btn secondary" type="button" onclick={copyLink}>{copied ? 'Tersalin' : 'Salin tautan'}</button>
				</div>
				<p class="hint" aria-live="polite">{copied ? 'Tautan tersalin ke papan klip.' : 'Jika tombol salin tidak bekerja, pilih teks lalu salin manual.'}</p>
			{/if}
		</section>
	{/if}

	<section class="card" aria-labelledby="add-guest-heading">
		<h2 id="add-guest-heading">Tambah tamu</h2>
		<form class="guest-form" method="POST" action="?/create">
			<label>Undangan
				<select class="select" name="invitationId" required>
					{#each data.invitations as invitation (invitation.id)}
						<option value={invitation.id} selected={invitation.id === data.selectedId}>{invitation.title}</option>
					{/each}
				</select>
			</label>
			<label>Nama tamu<input class="input" name="displayName" minlength="1" maxlength="160" required /></label>
			<label>Maksimal hadir<input class="input" type="number" name="maxAttendees" min="1" max="20" value="1" required /></label>
			<button class="btn primary" type="submit">Tambah tamu</button>
		</form>
	</section>

	<section class="card table-card" aria-labelledby="guest-table-heading">
		<h2 id="guest-table-heading">Tamu terdaftar</h2>
		{#if data.guests.length}
			<div class="table-wrap">
				<table>
					<thead>
						<tr><th>Nama</th><th>Maksimal</th><th>Status</th><th>Aksi</th></tr>
					</thead>
					<tbody>
						{#each data.guests as guest (guest.id)}
							<tr>
								<td class="cell-name">{guest.displayName}</td>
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
								<td class="actions">
									{#if !guest.revokedAt}
										{#if confirmRevoke === guest.id}
											<form method="POST" action="?/revoke" class="confirm-row">
												<input type="hidden" name="guestId" value={guest.id} />
												<span class="confirm-text">Cabut tautan tamu ini?</span>
												<button class="btn danger" type="submit">Ya, cabut</button>
												<button class="btn ghost" type="button" onclick={() => (confirmRevoke = null)}>Batal</button>
											</form>
										{:else}
											<button class="btn ghost" type="button" onclick={() => (confirmRevoke = guest.id)}>Cabut tautan</button>
										{/if}
									{/if}
									<form method="POST" action="?/regenerate" class="confirm-row">
										<input type="hidden" name="guestId" value={guest.id} />
										<label class="inline">
											<input type="checkbox" name="confirmRegenerate" value="yes" required />
											Tautan lama tidak berlaku
										</label>
										<button class="btn ghost" type="submit">Buat tautan baru</button>
									</form>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else}
			<p class="hint">Belum ada tamu pada undangan ini.</p>
		{/if}
	</section>

	<section class="card" aria-labelledby="wishes-heading">
		<div class="section-head">
			<h2 id="wishes-heading">Ucapan</h2>
			<form method="GET" class="filter">
				<input type="hidden" name="invitation" value={data.selectedId} />
				<label>Status
					<select class="select" name="wishStatus">
						<option value="" selected={data.wishStatus === ''}>Semua</option>
						<option value="pending" selected={data.wishStatus === 'pending'}>Menunggu</option>
						<option value="approved" selected={data.wishStatus === 'approved'}>Disetujui</option>
						<option value="rejected" selected={data.wishStatus === 'rejected'}>Ditolak</option>
					</select>
				</label>
				<button class="btn secondary" type="submit">Tampilkan</button>
			</form>
		</div>

		{#each data.wishes as wish (wish.id)}
			<article class="wish" data-wish-id={wish.id}>
				<p class="wish-head">
					<strong>{wish.displayName}</strong>
					<Badge tone={wish.status === 'approved' ? 'success' : wish.status === 'rejected' ? 'danger' : 'warning'}>
						{wish.status === 'pending' ? 'Menunggu' : wish.status === 'approved' ? 'Disetujui' : 'Ditolak'}
					</Badge>
				</p>
				<p class="wish-body">{wish.body}</p>
				<div class="actions">
					<form method="POST" action="?/moderate">
						<input type="hidden" name="wishId" value={wish.id} />
						<button class="btn secondary" name="decision" value="approved" type="submit">Setujui</button>
					</form>
					<form method="POST" action="?/moderate">
						<input type="hidden" name="wishId" value={wish.id} />
						<button class="btn ghost" name="decision" value="rejected" type="submit">Tolak</button>
					</form>
				</div>
			</article>
		{:else}
			<p class="hint">Tidak ada ucapan.</p>
		{/each}
	</section>
</div>

<style>
	.guests-page { display: grid; gap: var(--space-24); }
	.page-header { display: flex; justify-content: space-between; align-items: end; gap: var(--space-24); flex-wrap: wrap; }
	.eyebrow { letter-spacing: 0.14em; font-size: 0.75rem; color: var(--color-accent); font-weight: 600; text-transform: uppercase; margin: 0; }
	h1 { font: italic 600 clamp(1.75rem, 4vw, 2.75rem)/1.15 var(--font-heading); margin: var(--space-8) 0; }
	.lead { color: var(--color-muted); margin: 0; }
	h2 { font: 600 1.25rem var(--font-heading); margin: 0 0 var(--space-16); }

	.card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: var(--space-24); min-width: 0; }

	.summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: var(--space-16); margin: 0; }
	.summary-grid div { padding: var(--space-12); background: #FBF7F1; border-radius: var(--radius-sm); }
	.summary-grid dt { font-size: 0.8125rem; color: var(--color-muted); }
	.summary-grid dd { margin: var(--space-4) 0 0; font: 600 1.5rem var(--font-heading); }

	.notice { border-color: #DCEEE2; background: var(--color-green-light); }
	.notice-text { margin: 0 0 var(--space-12); color: var(--color-green); font-size: 0.9375rem; }
	.link-label { display: block; font-size: 0.8125rem; color: var(--color-muted); margin-bottom: var(--space-4); }
	.copy-row { display: flex; gap: var(--space-8); flex-wrap: wrap; }
	.copy-row .input { flex: 1; min-width: 220px; }
	.hint { font-size: 0.8125rem; color: var(--color-muted); margin: var(--space-8) 0 0; }

	.guest-form { display: grid; grid-template-columns: 1.4fr 1.6fr 0.8fr auto; gap: var(--space-12); align-items: end; }
	.guest-form label { display: block; font-size: 0.875rem; color: var(--color-muted); }

	.table-wrap { overflow-x: auto; max-width: 100%; }
	table { width: 100%; border-collapse: collapse; min-width: 640px; }
	th, td { padding: var(--space-12); border-bottom: 1px solid var(--color-border); text-align: left; vertical-align: top; font-size: 0.9375rem; }
	th { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-muted); }
	.cell-name { font-weight: 500; }
	.actions { display: flex; gap: var(--space-8); flex-wrap: wrap; align-items: center; }
	.confirm-row { display: flex; gap: var(--space-8); align-items: center; flex-wrap: wrap; }
	.confirm-text { font-size: 0.8125rem; color: var(--color-danger); }
	label.inline { display: flex; align-items: center; gap: var(--space-4); font-size: 0.8125rem; margin: 0; }
	label.inline input[type='checkbox'] { width: 16px; height: 16px; margin: 0; }

	.btn { display: inline-flex; align-items: center; justify-content: center; gap: var(--space-8); box-sizing: border-box; border-radius: var(--radius-sm); border: 1px solid transparent; padding: 10px 16px; font: 500 0.9375rem var(--font-body); cursor: pointer; text-decoration: none; transition: background var(--transition-fast), border-color var(--transition-fast); }
	.btn:focus-visible { outline: var(--focus-ring); outline-offset: 2px; }
	.btn.primary { background: var(--color-accent); color: #fff; }
	.btn.primary:hover { background: var(--color-accent-hover); }
	.btn.secondary { background: var(--color-surface); color: var(--color-ink); border-color: var(--color-border); }
	.btn.secondary:hover { border-color: var(--color-border-hover); }
	.btn.ghost { background: transparent; color: var(--color-muted); border-color: transparent; padding: 8px 10px; font-size: 0.875rem; }
	.btn.ghost:hover { background: rgba(62, 52, 43, 0.06); color: var(--color-ink); }
	.btn.danger { background: var(--color-danger); color: #fff; }

	.input, .select { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: var(--color-surface); color: var(--color-ink); font: 1rem var(--font-body); }
	.input:focus-visible, .select:focus-visible { outline: var(--focus-ring); border-color: var(--color-accent); }
	label { display: block; font-size: 0.875rem; color: var(--color-muted); }

	.section-head { display: flex; justify-content: space-between; align-items: end; gap: var(--space-16); flex-wrap: wrap; margin-bottom: var(--space-16); }
	.section-head h2 { margin: 0; }
	.filter { display: flex; gap: var(--space-8); align-items: end; flex-wrap: wrap; }
	.filter .select { min-width: 140px; }

	.wish { padding: var(--space-16) 0; border-top: 1px solid var(--color-border); }
	.wish:first-of-type { border-top: 0; }
	.wish-head { display: flex; align-items: center; gap: var(--space-8); margin: 0 0 var(--space-8); }
	.wish-body { margin: 0 0 var(--space-12); font-size: 0.9375rem; }

	@media (max-width: 780px) {
		.guest-form { grid-template-columns: 1fr; }
		.guest-form :global(.btn), .guest-form .btn { width: 100%; }
		.section-head { flex-direction: column; align-items: stretch; }
	}
</style>
