<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let linkInput = $state<HTMLInputElement>();
	let copied = $state(false);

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
</script>

<h1>Daftar tamu</h1>

{#if form?.message}
	<section class="notice" role="status" aria-live="polite">
		<p>{form.message}</p>
		{#if form.personalLink}
			<label for="personal-link">Tautan personal tamu</label>
			<div class="copy-row">
				<input id="personal-link" bind:this={linkInput} readonly value={form.personalLink} />
				<button type="button" onclick={copyLink}>{copied ? 'Tersalin' : 'Salin tautan'}</button>
			</div>
			<p class="hint" aria-live="polite">{copied ? 'Tautan tersalin ke papan klip.' : 'Jika tombol salin tidak bekerja, pilih teks lalu salin manual.'}</p>
		{/if}
	</section>
{/if}

<form method="POST" action="?/create">
	<label>Undangan
		<select name="invitationId" required>
			{#each data.invitations as invitation}
				<option value={invitation.id} selected={invitation.id === data.selectedId}>{invitation.title}</option>
			{/each}
		</select>
	</label>
	<label>Nama tamu<input name="displayName" minlength="1" maxlength="160" required /></label>
	<label>Maksimal hadir<input type="number" name="maxAttendees" min="1" max="20" value="1" required /></label>
	<button type="submit">Tambah tamu</button>
</form>

<table>
	<thead><tr><th>Nama</th><th>Maksimal</th><th>Status</th><th>Aksi</th></tr></thead>
	<tbody>
		{#each data.guests as guest (guest.id)}
			<tr>
				<td>{guest.displayName}</td>
				<td>{guest.maxAttendees}</td>
				<td>{guest.revokedAt ? 'Dicabut' : 'Aktif'}</td>
				<td class="actions">
					{#if !guest.revokedAt}
						<form method="POST" action="?/revoke">
							<input type="hidden" name="guestId" value={guest.id} />
							<button type="submit">Cabut tautan</button>
						</form>
					{/if}
					<form method="POST" action="?/regenerate">
						<input type="hidden" name="guestId" value={guest.id} />
						<label class="inline">
							<input type="checkbox" name="confirmRegenerate" value="yes" required />
							Tautan lama tidak berlaku
						</label>
						<button type="submit">Buat tautan baru</button>
					</form>
				</td>
			</tr>
		{/each}
	</tbody>
</table>

<style>
	.notice { margin: 16px 0; padding: 12px 16px; border: 1px solid #0a7; background: #f2fbf7; max-width: 640px; }
	.copy-row { display: flex; gap: 8px; }
	.copy-row input { flex: 1; padding: 8px; }
	.hint { font-size: 0.85rem; color: #444; }
	label { display: block; margin: 12px 0; }
	label.inline { display: inline; margin: 0 6px 0 0; font-size: 0.85rem; }
	input, select { display: block; padding: 8px; width: 100%; max-width: 420px; }
	input[type='checkbox'] { display: inline; width: auto; padding: 0; }
	button { padding: 9px 14px; }
	table { margin-top: 28px; border-collapse: collapse; width: 100%; max-width: 960px; }
	th, td { padding: 10px; border-bottom: 1px solid #ddd; text-align: left; vertical-align: top; }
	.actions { display: flex; gap: 16px; flex-wrap: wrap; }
</style>
